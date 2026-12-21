// Renders the karak video (horizontal 16:9, 1920x1080) with Playwright and encodes it with ffmpeg.
// Usage:
//   node render-video.js still <seconds> <out.png>        one frame, for checking
//   node render-video.js range <from> <to> <out.mp4>      a stretch of the video, silent
// Scene lengths come from timeline.json (written by prepare-voice.py from the real voice).
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { SCENES } = require('./scenes');
const { seg } = require('./anim-kit');
const P = require('./props');
const { setTalk, setNow } = require('./lib');
const { makeTalk } = require('./talk');
const { TL, WORDS, D, START, TOTAL } = require('./timing');

const FW = 1920, FH = 1080, FPS = 30;
const ARGS = process.argv.slice(2);
const TMP = path.join(__dirname, '../output');
const FONT = 'file://' + path.resolve(__dirname, '../../../fonts/Cairo-Variable.woff2');
// Stiko's mouth (and whoever is talking) follows the voice.
const talkAt = makeTalk(TL, __dirname, FPS);

// Narration, one paragraph per scene, split into short caption chunks placed on their words.
const LINES = fs.readFileSync(path.join(__dirname, '../05-voiceover/voiceover.txt'), 'utf8').trim().split(/\n\s*\n/);
const chunksOf = (text) => text.replace(/\s+/g, ' ').split(/(?<=[…؟!.:])\s+/).map((s) => s.trim()).filter(Boolean)
  .flatMap((s) => (s.length > 44 ? s.split(/(?<=،)\s+/) : [s]));
const CAPS = LINES.map((text, i) => {
  const parts = chunksOf(text);
  const [a, b] = TL.speech[i];
  const words = WORDS[i + 1];
  const counts = parts.map((s) => s.split(' ').length);
  if (words.length !== counts.reduce((x, y) => x + y, 0)) throw new Error(`scene ${i + 1}: caption words do not match the voice`);
  let k = 0;
  const starts = counts.map((n) => { const w = words[k]; k += n; return a + w[1]; });
  return parts.map((s, j) => ({ from: j ? starts[j] : a - 0.1, to: j + 1 < parts.length ? starts[j + 1] : Math.min(b + 0.3, D[i] - 0.3), text: s }));
});

function frameAt(T) {
  let i = START.findIndex((s, k) => T >= s && T < s + D[k]);
  if (i < 0) i = D.length - 1;
  const t = T - START[i], d = D[i];
  setTalk(talkAt(T));
  setNow(T);
  let svg = SCENES[i + 1](t, d);
  // Scene changes are straight cuts, like a film: no wipes or flashes between scenes.
  // End of the video: fade out.
  const black = i === D.length - 1 ? seg(t, d - 0.6, d) : 0;
  if (black > 0) svg += `<rect width="${FW}" height="${FH}" fill="#000" opacity="${black}"/>`;
  const cap = CAPS[i].find((c) => t >= c.from && t < c.to);
  return { svg: P.SHMAGH + svg, cap: cap ? cap.text : '' };
}

const SHELL = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:Cairo;src:url(${FONT}) format('woff2');font-weight:200 1000}
html,body{margin:0;width:${FW}px;height:${FH}px;overflow:hidden;background:#000}
svg{position:absolute;inset:0}
#cap{position:absolute;left:120px;right:120px;bottom:48px;display:flex;justify-content:center}
#cap span{font:800 50px/1.45 Cairo;color:#fff;background:rgba(23,23,28,.8);padding:8px 34px 14px;border-radius:30px;text-align:center;max-width:1500px}
#cap span:empty{display:none}
</style></head><body>
<svg id="v" xmlns="http://www.w3.org/2000/svg" width="${FW}" height="${FH}" viewBox="0 0 ${FW} ${FH}"></svg>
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
  return { b, page, file };
}

const draw = (page, f) => page.evaluate(({ svg, cap }) => {
  document.getElementById('v').innerHTML = svg;
  document.querySelector('#cap span').textContent = cap;
}, f);

(async () => {
  const [mode, a, b, out] = ARGS;
  const { b: browser, page, file } = await openPage();
  if (mode === 'still') {
    await draw(page, frameAt(Number(a)));
    await page.screenshot({ path: b });
  } else if (mode === 'stills') {
    // Several frames: node render-video.js stills <dir> t1 t2 ...
    for (const tt of ARGS.slice(2)) { await draw(page, frameAt(Number(tt))); await page.screenshot({ path: path.join(a, `f-${Number(tt).toFixed(2)}.png`) }); }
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
  fs.rmSync(file, { force: true });
})();
