// Thumbnails: 1280x720 for the horizontal video and 1080x1920 for the Shorts cover.
// Usage: node draw-thumbnails.js   (writes ../07-thumbnail/*.png)
const path = require('path');
const CODE = __dirname;
const { chromium } = require('playwright');
const { C, g, stiko, drop } = require(path.join(CODE, 'lib'));
const P = require(path.join(CODE, 'props'));
const B = require(path.join(CODE, 'bg'));
const { camel } = require(path.join(CODE, 'camel'));
const FONT = 'file://' + path.resolve(__dirname, '../../../fonts/Cairo-Variable.woff2');
const OUT = path.join(__dirname, '../07-thumbnail');
const at = (x, y, s, b) => g(`translate(${x} ${y}) scale(${s})`, b);
const txt = (x, y, size, fill, s, extra = '') => `<text x="${x}" y="${y}" font-family="Cairo" font-weight="900" font-size="${size}" fill="${fill}" stroke="${C.INK}" stroke-width="${size * 0.16}" paint-order="stroke" stroke-linejoin="round" text-anchor="middle" direction="rtl" ${extra}>${s}</text>`;
const flakes = (pts) => pts.map(([x, y, s, r]) => P.flake(x, y, s, r)).join('');
const shocked = (o = {}) => stiko({ pose: 'armsUp', face: 'surprised', ...o }) + P.flake(0, 38, 0.55, 12) + drop(84, -10) + drop(-80, 6, 0.8);

const wide = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
${P.SHMAGH}${g('scale(1.1852) translate(0 -470)', B.outdoor('snow', 1000, []) + P.snowGround(1000))}
${at(1190, 115, 0.62, P.sun(0, 0, 100))}<ellipse cx="1190" cy="62" rx="46" ry="15" fill="#fff" stroke="${C.INK}" stroke-width="5"/>
${at(330, 330, 1.45, shocked())}
${camel(1060, 705, 0.36)}
${txt(860, 250, 190, '#fff', 'ثلج')}
${txt(860, 420, 120, C.ORANGE, 'في الخليج؟!')}
${flakes([[600, 80, 1.1, 10], [860, 600, 0.9, 30], [80, 600, 1, 0], [690, 640, 0.8, 20], [1010, 210, 0.8, 40]])}
</svg>`;

const tall = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
${P.SHMAGH}${B.outdoor('snow', 1250, [])}${P.snowGround(1250)}
${at(540, 1010, 2.1, shocked())}
${camel(250, 1880, 0.42)}
<rect x="330" y="120" width="420" height="120" rx="40" fill="${C.ORANGE}" stroke="${C.INK}" stroke-width="8"/>
${txt(540, 212, 92, '#fff', 'ماذا لو')}
${txt(540, 430, 200, '#fff', 'ثلج')}
${txt(540, 600, 130, '#fff', 'في الخليج؟!')}
${flakes([[120, 160, 1.2, 10], [960, 150, 1.1, 30], [90, 760, 1, 0], [990, 720, 0.9, 20], [880, 1780, 1, 40]])}
</svg>`;

(async () => {
  const b = await chromium.launch();
  for (const [name, svg, w, h] of [['thumbnail-16x9', wide, 1280, 720], ['cover-9x16', tall, 1080, 1920]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<style>@font-face{font-family:Cairo;src:url(${FONT}) format('woff2');font-weight:200 1000}body{margin:0}</style>${svg}`);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, `${name}.png`) });
  }
  await b.close();
  console.log('ok');
})();
