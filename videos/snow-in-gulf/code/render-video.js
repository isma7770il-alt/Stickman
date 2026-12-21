// Renders the animated video frames with Playwright and encodes them with ffmpeg.
// Usage:
//   node render-video.js still <seconds> <out.png>        one frame, for checking
//   node render-video.js range <from> <to> <out.mp4>      a stretch of the video, silent
// Add --wide to either for the horizontal 16:9 version (1920x1080).
// Scene lengths come from timeline.json when it exists (written after the voice is
// measured), otherwise from the script.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const WIDE = process.argv.includes('--wide');
const ARGS = process.argv.slice(2).filter((x) => x !== '--wide');
const [FW, FH] = WIDE ? [1920, 1080] : [1080, 1920];
const { SCENES } = require(WIDE ? './video-scenes-wide' : './video-scenes');
const { seg, lerp } = require('./anim-kit');
const P = require('./props');
const { C, setTalk } = require('./lib');
const { makeTalk } = require('./talk');

const FPS = 30;
const TMP = path.join(__dirname, '../output');
const FONT = 'file://' + path.resolve(__dirname, '../../../fonts/Cairo-Variable.woff2');
const TL = fs.existsSync(path.join(__dirname, 'timeline.json'))
  ? JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'), 'utf8'))
  : { durations: [6, 8, 7, 10, 9, 9, 10, 7, 13, 11], speech: null };
const D = TL.durations;
const START = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0));
const TOTAL = D.reduce((a, b) => a + b, 0);
// Stiko's mouth follows his voice.
const talkAt = makeTalk(TL, __dirname, FPS);

// Narration, one paragraph per scene, split into short caption chunks.
const LINES = fs.readFileSync(path.join(__dirname, '../05-voiceover/voiceover.txt'), 'utf8').trim().split(/\n\s*\n/);
const chunksOf = (text) => text.replace(/\s+/g, ' ').split(/(?<=[…؟!.])\s+/).map((s) => s.trim()).filter(Boolean)
  .flatMap((s) => (s.length > 42 ? s.split(/(?<=،)\s+/) : [s]));
// Where the caption sits in each scene, so it never covers a face.
// The wide version keeps every caption at the bottom.
const CAP_POS = WIDE ? {} : { 2: 'high', 5: 'high', 6: 'high', 7: 'high', 9: 'mid' };
// Word timings from the voice (05-voiceover/words.json), when they exist, place each
// caption exactly on its words; otherwise captions share the speech window by length.
const WORDS_FILE = path.join(__dirname, '../05-voiceover/words.json');
const WORDS = TL.speech && fs.existsSync(WORDS_FILE) ? JSON.parse(fs.readFileSync(WORDS_FILE, 'utf8')) : {};
const CAPS = LINES.map((text, i) => {
  const parts = chunksOf(text);
  // Speech window inside the scene: measured from the voice when available.
  const [a, b] = TL.speech ? TL.speech[i] : [0.2, D[i] - 0.3];
  const words = WORDS[i + 1];
  const counts = parts.map((s) => s.split(' ').length);
  if (words && words.length === counts.reduce((x, y) => x + y, 0)) {
    let k = 0;
    const starts = counts.map((n) => { const w = words[k]; k += n; return a + w[1]; });
    return parts.map((s, j) => ({ from: j ? starts[j] : a, to: j + 1 < parts.length ? starts[j + 1] : Math.min(b + 0.2, D[i] - 0.4), text: s }));
  }
  const total = parts.reduce((x, s) => x + s.length, 0);
  let t = a;
  return parts.map((s) => { const len = (b - a) * s.length / total; const c = { from: t, to: t + len, text: s }; t += len; return c; });
});

// Every scene change is a snow wipe: a wave of snow sweeps across from right to left,
// hiding the old scene ahead of it and showing the new one behind it.
const WIPE = 0.4; // seconds on each side of the cut
function snowWipe(p) {
  const r = 120, xl = lerp(FW + r, -(FW + 3 * r), p), xr = xl + FW + 2 * r;
  const bumps = [];
  for (let k = 0; k * 1.5 * r < FH + 2 * r; k++) {
    const y = -r + k * 1.5 * r, rr = k % 2 ? 0.82 * r : r;
    bumps.push([xl - (k % 3 === 1 ? 0.3 * r : 0), y, rr], [xr + (k % 2 ? 0.25 * r : 0), y + 0.75 * r, rr]);
  }
  const shapes = (attrs) => `<rect x="${xl}" y="-40" width="${xr - xl}" height="${FH + 80}" ${attrs}/>` +
    bumps.map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}" ${attrs}/>`).join('');
  let deco = '';
  const cols = Math.max(2, Math.round(FW / 380)), rows = Math.max(2, Math.round(FH / 380));
  for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) {
    deco += P.flake(xl + r + (a + 0.5) * (FW / cols) + (b % 2 ? 70 : -40), (b + 0.5) * (FH / rows), 1 + ((a + b) % 3) * 0.3, p * 240 + a * 40);
  }
  let puffs = '';
  for (let j = 0; j < 7; j++) {
    puffs += `<circle cx="${xr + r + 40 + (j % 3) * 55 + p * 120}" cy="${FH * (0.08 + 0.135 * j)}" r="${16 + (j % 3) * 7}" fill="${C.SNOW}" stroke="${C.INK}" stroke-width="5"/>`;
  }
  return shapes(`fill="${C.INK}" stroke="${C.INK}" stroke-width="16"`) + shapes(`fill="${C.SNOW}"`) + deco + puffs;
}

function frameAt(T) {
  let i = START.findIndex((s, k) => T >= s && T < s + D[k]);
  if (i < 0) i = D.length - 1;
  const t = T - START[i], d = D[i];
  setTalk(talkAt(T));
  let svg = SCENES[i + 1](t, d);
  const cut = START.slice(1).find((B) => Math.abs(T - B) < WIPE);
  if (cut !== undefined) svg += snowWipe(0.5 - 0.5 * Math.cos(Math.PI * seg(T, cut - WIPE, cut + WIPE)));
  // End of the video: fade out.
  const black = i === D.length - 1 ? seg(t, d - 0.5, d) : 0;
  if (black > 0) svg += `<rect width="${FW}" height="${FH}" fill="#000" opacity="${black}"/>`;
  const cap = CAPS[i].find((c) => t >= c.from && t < c.to);
  const title = T < 2.6 ? Math.min(seg(T, 0, 0.25), 1 - seg(T, 2.3, 2.6)) : 0;
  return { svg: P.SHMAGH + svg, cap: cap ? cap.text : '', pos: CAP_POS[i + 1] || 'low', title };
}

const SHELL = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:Cairo;src:url(${FONT}) format('woff2');font-weight:200 1000}
html,body{margin:0;width:${FW}px;height:${FH}px;overflow:hidden;background:#000}
svg{position:absolute;inset:0}
#cap{position:absolute;left:70px;right:70px;bottom:430px;display:flex;justify-content:center}
#cap.high{top:300px;bottom:auto}#cap.mid{top:560px;bottom:auto}
#cap span{font:800 60px/1.45 Cairo;color:#fff;background:rgba(23,23,28,.8);padding:10px 34px 16px;border-radius:30px;text-align:center;max-width:900px}
#cap span:empty{display:none}
#title{position:absolute;top:190px;left:60px;right:60px;display:flex;justify-content:center}
#title span{font:900 74px/1.35 Cairo;color:#fff;background:#FF6A2B;border:7px solid #17171C;padding:8px 40px 18px;border-radius:36px;text-align:center}
${WIDE ? `#cap{bottom:56px;left:120px;right:120px}#cap span{font-size:52px;max-width:1500px}
#title{top:44px}#title span{font-size:66px}` : ''}
</style></head><body>
<svg id="v" xmlns="http://www.w3.org/2000/svg" width="${FW}" height="${FH}" viewBox="0 0 ${FW} ${FH}"></svg>
<div id="title"><span>ماذا لو نزل ثلج في الخليج؟</span></div>
<div id="cap"><span></span></div>
</body></html>`;

async function openPage() {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: FW, height: FH } });
  fs.mkdirSync(TMP, { recursive: true });
  const file = path.join(TMP, `frame-shell-${process.pid}.html`);
  fs.writeFileSync(file, SHELL);
  await page.goto('file://' + file);
  await page.evaluate(() => document.fonts.ready);
  return { b, page };
}

const draw = (page, f) => page.evaluate(({ svg, cap, pos, title }) => {
  document.getElementById('v').innerHTML = svg;
  document.getElementById('cap').className = pos;
  document.querySelector('#cap span').textContent = cap;
  document.getElementById('title').style.opacity = title;
}, f);

(async () => {
  const [mode, a, b, out] = ARGS;
  const { b: browser, page } = await openPage();
  if (mode === 'still') {
    await draw(page, frameAt(Number(a)));
    await page.screenshot({ path: b });
  } else {
    const from = Math.round(Number(a) * FPS), to = Math.min(Math.round(Number(b) * FPS), Math.round(TOTAL * FPS));
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let n = from; n < to; n++) {
      await draw(page, frameAt(n / FPS));
      const jpg = await page.screenshot({ type: 'jpeg', quality: 93 });
      if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
    console.log(`frames ${from}-${to} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  await browser.close();
})();

module.exports = { TOTAL };
