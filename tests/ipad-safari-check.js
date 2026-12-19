/*
 * فحص تشغيل الاستوديو في ظروف iPad Safari الصعبة.
 * Run: node tests/ipad-safari-check.js   (needs Playwright + Chromium)
 * Each case taps Play and checks: timer advances, picture is not black, no page errors.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };

const CASES = {
  normal: '',
  // Safari: state "running" but currentTime stays at 0 until audio is unlocked / while muted
  frozenClock: `(() => { const R = window.AudioContext; class F extends R { get currentTime() { return 0; } } window.AudioContext = F; window.webkitAudioContext = F; })();`,
  // context never leaves "suspended" and resume() never resolves
  suspended: `(() => { const R = window.AudioContext; class F extends R { get currentTime() { return 0; } get state() { return 'suspended'; } resume() { return new Promise(() => {}); } } window.AudioContext = F; })();`,
  // older iPad: only webkitAudioContext
  webkitOnly: `(() => { const R = window.AudioContext; class F extends R { get currentTime() { return 0; } } window.webkitAudioContext = F; window.AudioContext = undefined; })();`,
  // no Web Audio at all
  noAudio: `(() => { window.AudioContext = undefined; window.webkitAudioContext = undefined; })();`,
  // audio clock starts 2 s late (must re-sync)
  lateClock: `(() => { const R = window.AudioContext; class F extends R { constructor() { super(); this._t0 = performance.now(); } get currentTime() { const r = super.currentTime; return performance.now() - this._t0 < 2000 ? 0 : Math.max(0, r - 2); } } window.AudioContext = F; })();`,
  // node creation throws
  throwingNodes: `(() => { const R = window.AudioContext; class F extends R { createBufferSource() { throw new Error('x'); } createOscillator() { throw new Error('x'); } } window.AudioContext = F; })();`,
};

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/index.html';
  const browser = await chromium.launch();
  let failed = 0;
  for (const [name, stub] of Object.entries(CASES)) {
    const ctx = await browser.newContext({ ...devices['iPad Pro 11 landscape'] });
    if (stub) await ctx.addInitScript(stub);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForTimeout(1200);
    await page.tap('#bigPlay');
    await page.waitForTimeout(2600);
    const r = await page.evaluate(() => {
      const cv = document.getElementById('cv');
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let sum = 0, n = 0;
      for (let i = 0; i < d.length; i += 4 * 97) { sum += d[i] + d[i + 1] + d[i + 2]; n++; }
      const au = KS.app.audio, now = au.now();
      return { t: KS.app.debug.t, counter: document.getElementById('tCur').textContent, bright: sum / n / 3, audioLag: now === null ? null : now - KS.app.debug.t };
    });
    let ok = r.t > 2.2 && r.t < 3.0 && r.counter === '0:02' && r.bright > 40 && errors.length === 0;
    if (name === 'lateClock') {
      await page.waitForTimeout(2500);
      const lag = await page.evaluate(() => KS.app.audio.now() - KS.app.debug.t);
      ok = ok && Math.abs(lag) < 0.2;
    }
    if (!ok) failed++;
    console.log((ok ? 'PASS ' : 'FAIL ') + name, JSON.stringify(r), errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close();
  server.close();
  console.log(failed ? failed + ' case(s) FAILED' : 'ALL PASS');
  process.exit(failed ? 1 : 0);
});
