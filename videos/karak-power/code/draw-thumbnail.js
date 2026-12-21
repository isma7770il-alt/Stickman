// YouTube thumbnail, 1280x720: Stiko on the rooftop holds a car up with one hand and a karak in
// the other, the haboob behind him. Usage: node draw-thumbnail.js  (writes ../07-thumbnail/thumbnail-16x9.png)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { C, g, stiko } = require('./lib');
const P = require('./props');
const B = require('./bg');
const { farCity } = require('./kit');
const FONT = 'file://' + path.resolve(__dirname, '../../../fonts/Cairo-Variable.woff2');
const OUT = path.join(__dirname, '../07-thumbnail');
const at = (x, y, s, body) => g(`translate(${x} ${y}) scale(${s})`, body);

// The world is drawn at 1920x1080 and scaled to 1280x720.
const world = B.sky('dust') + g('translate(1920 0) scale(-1 1)', P.haboob(760, 60, 760, 1.2)) + farCity(730, 'dust', 0.42) + B.roof(760, 'dust') + P.waterTank(150, 880, 0.7);
// Stiko: right hand up under the car, left hand holding a karak forward.
const sx = 900, feet = 700, s = 1.0, top = feet - 362 * s;
const hand = [sx + 96 * s, top - 150 * s];
const arms = { L: { s: [-52, 116], c: [-120, 150], h: [-150, 92] } };
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
${P.SHMAGH}${g('scale(0.6667)', world)}
${P.aura(sx, feet - 230, 2.4, 0.4)}
<ellipse cx="${sx}" cy="${feet}" rx="120" ry="17" fill="#000" fill-opacity="0.16"/>
${at(sx, top, s, stiko({ pose: 'liftOne', arms, face: 'wink', front: P.karak(-144, 126, 0.55, { t: 0.5 }) }))}
${P.car(hand[0], hand[1] + 16, 0.95, { color: C.RED })}
${P.sparkle(1180, 300, 1.1, 20)}${P.sparkle(700, 120, 0.8, 0)}
${P.txt(330, 230, 120, '#fff', 'كوب كرك')}
${P.txt(330, 400, 112, C.ORANGE, 'أقوى مرتين؟!')}
</svg>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.setContent(`<style>@font-face{font-family:Cairo;src:url(${FONT}) format('woff2');font-weight:200 1000}body{margin:0}</style>${svg}`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(OUT, 'thumbnail-16x9.png') });
  await b.close();
  console.log('ok');
})();
