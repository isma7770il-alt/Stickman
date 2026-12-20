// Renders the animated video frames with Playwright and encodes them with ffmpeg.
// Usage:
//   node render-video.js still <seconds> <out.png>        one frame, for checking
//   node render-video.js range <from> <to> <out.mp4>      a stretch of the video, silent
// Scene lengths come from timeline.json when it exists (written after the voice is
// measured), otherwise from the script.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { SCENES, E, seg } = require('./video-scenes');
const P = require('./props');

const FPS = 30;
const TMP = path.join(__dirname, '../output');
const FONT = 'file://' + path.resolve(__dirname, '../../../fonts/Cairo-Variable.woff2');
const TL = fs.existsSync(path.join(__dirname, 'timeline.json'))
  ? JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'), 'utf8'))
  : { durations: [6, 8, 7, 10, 9, 9, 10, 7, 13, 11], speech: null };
const D = TL.durations;
const START = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0));
const TOTAL = D.reduce((a, b) => a + b, 0);

// Narration, one paragraph per scene, split into short caption chunks.
const LINES = fs.readFileSync(path.join(__dirname, '../05-voiceover/voiceover.txt'), 'utf8').trim().split(/\n\s*\n/);
const chunksOf = (text) => text.replace(/\s+/g, ' ').split(/(?<=[…؟!.])\s+/).map((s) => s.trim()).filter(Boolean)
  .flatMap((s) => (s.length > 42 ? s.split(/(?<=،)\s+/) : [s]));
// Where the caption sits in each scene, so it never covers a face.
const CAP_POS = { 2: 'high', 5: 'high', 6: 'high', 7: 'high', 9: 'mid' };
const CAPS = LINES.map((text, i) => {
  const parts = chunksOf(text);
  const total = parts.reduce((a, s) => a + s.length, 0);
  // Speech window inside the scene: measured from the voice when available.
  const [a, b] = TL.speech ? TL.speech[i] : [0.2, D[i] - 0.3];
  let t = a;
  return parts.map((s) => { const len = (b - a) * s.length / total; const c = { from: t, to: t + len, text: s }; t += len; return c; });
});

function frameAt(T) {
  let i = START.findIndex((s, k) => T >= s && T < s + D[k]);
  if (i < 0) i = D.length - 1;
  const t = T - START[i], d = D[i];
  let svg = SCENES[i + 1](t, d);
  // Scene 3 -> 4: sideways swipe.
  if (i === 2 && t > d - 0.35) {
    const p = E.inOut(seg(t, d - 0.35, d));
    svg = `<g transform="translate(${-1080 * p} 0)">${svg}</g><g transform="translate(${1080 * (1 - p)} 0)">${SCENES[4](0, D[3])}</g>`;
  }
  // Scene 9 -> 10: dip to black. End of video: fade out.
  let black = 0;
  if (i === 8) black = seg(t, d - 0.3, d);
  if (i === 9) black = Math.max(1 - seg(t, 0, 0.3), seg(t, d - 0.5, d));
  if (black > 0) svg += `<rect width="1080" height="1920" fill="#000" opacity="${black}"/>`;
  const cap = CAPS[i].find((c) => t >= c.from && t < c.to);
  const title = T < 2.6 ? Math.min(seg(T, 0, 0.25), 1 - seg(T, 2.3, 2.6)) : 0;
  return { svg: P.SHMAGH + svg, cap: cap ? cap.text : '', pos: CAP_POS[i + 1] || 'low', title };
}

const SHELL = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:Cairo;src:url(${FONT}) format('woff2');font-weight:200 1000}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#000}
svg{position:absolute;inset:0}
#cap{position:absolute;left:70px;right:70px;bottom:430px;display:flex;justify-content:center}
#cap.high{top:300px;bottom:auto}#cap.mid{top:560px;bottom:auto}
#cap span{font:800 60px/1.45 Cairo;color:#fff;background:rgba(23,23,28,.8);padding:10px 34px 16px;border-radius:30px;text-align:center;max-width:900px}
#cap span:empty{display:none}
#title{position:absolute;top:190px;left:60px;right:60px;display:flex;justify-content:center}
#title span{font:900 74px/1.35 Cairo;color:#fff;background:#FF6A2B;border:7px solid #17171C;padding:8px 40px 18px;border-radius:36px;text-align:center}
</style></head><body>
<svg id="v" xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"></svg>
<div id="title"><span>ماذا لو نزل ثلج في الخليج؟</span></div>
<div id="cap"><span></span></div>
</body></html>`;

async function openPage() {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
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
  const [mode, a, b, out] = process.argv.slice(2);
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
