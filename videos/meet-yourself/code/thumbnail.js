// The thumbnail, 1280x720. Usage: node thumbnail.js OUT.png [tall]   (tall: 1080x1920, for the short)
process.env.CALM = '1'; const { chromium } = require('playwright'), { open } = require('./film'), K = require('./kit'), { st, R, N, F, put, txt, glow, me, older, bigPhone, tear } = K, { svg } = require('./sets');
const ray = (x, y, c) => N(18, (i) => { const a = i * Math.PI / 9; return `<path d="M${x} ${y} L${F(x + 1900 * Math.cos(a))} ${F(y + 1900 * Math.sin(a))} L${F(x + 1900 * Math.cos(a + .17))} ${F(y + 1900 * Math.sin(a + .17))} Z" fill="${c}" opacity=".16"/>`; });
const art = R(0, 0, 960, 1080, '#FFB52E') + R(960, 0, 960, 1080, '#8E1230') + ray(960, 640, '#fff') + glow(960, 660, 620, 1)
  + me(400, 1500, 2.25, { turn: .5, pose: 'down', face: 'surprised' }) + older(1530, 1500, 2.25, { turn: -.45, pose: 'down', face: 'sad' }) + tear(1400, 800, 3.2, .35)
  + put(960, 690, .82, -6, bigPhone(.3, { mode: 'ring', thumb: 0, bars: 1 }))
  + [['أنت الحين', 210, '#7B4AE2'], ['بعد ٢٠ سنة', 1690, '#1E1B2E']].map(([w, x, c]) => put(x, 150, 1, 0, R(-190, -66, 380, 132, c, 10, 40) + txt(0, 24, 68, w, '#fff'))).join('')
  + put(960, 215, 1, -3, txt(0, 0, 270, 'رد عليه!', '#FFE234', 46));
const tag = (w, x, y, c) => put(x, y, 1, 0, R(-190, -66, 380, 132, c, 10, 40) + txt(0, 24, 68, w, '#fff'));
const tall = R(0, 0, 540, 1920, '#FFB52E') + R(540, 0, 540, 1920, '#8E1230') + ray(540, 860, '#fff') + glow(540, 860, 620, 1)
  + put(540, 790, .88, -6, bigPhone(.3, { mode: 'ring', thumb: 0, bars: 1 }) + R(-189, 608, 429, 900, '#7B4AE2', 12))
  + me(240, 2130, 1.9, { turn: .5, pose: 'down', face: 'surprised' }) + older(840, 2130, 1.9, { turn: -.45, pose: 'down', face: 'sad' }) + tear(732, 1539, 2.7, .35)
  + tag('أنت الحين', 215, 1130, '#7B4AE2') + tag('بعد ٢٠ سنة', 865, 1130, '#1E1B2E') + put(540, 330, 1, -3, txt(0, 0, 270, 'رد عليه!', '#FFE234', 46));
(async () => { const T = process.argv[3] === 'tall', b = await chromium.launch(), p = await open(b);
  if (T) { await p.setViewportSize({ width: 1080, height: 1920 }); await p.evaluate(() => { const o = document.getElementById('over'); o.setAttribute('width', 1080); o.setAttribute('height', 1920); o.setAttribute('viewBox', '0 0 1080 1920'); }); }
  await p.evaluate((f) => window.show(f), T ? { L: [], cam: 'none', over: tall } : { L: [svg(art)], cam: 'none', over: '' }); const s = await p.screenshot({ type: 'png' }); await b.close(); require('child_process').execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', '-', '-vf', T ? 'scale=1080:1920' : 'scale=1280:720:flags=lanczos', process.argv[2]], { input: s }); })();
