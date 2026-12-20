// Usage: node render.js 1 2 3 ...   (no numbers = all scenes).
// Writes the still scenes to ../03-scenes/scene-NN.png and scenes-sheet.png (working files go to ../output/).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '../03-scenes'), TMP = path.join(__dirname, '../output');
const FONT = 'file://' + path.resolve(__dirname, '../../../fonts/Cairo-Variable.woff2');
fs.mkdirSync(TMP, { recursive: true });
const { W, H, SCENES } = require('./scenes');
const ids = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : Object.keys(SCENES).map(Number);
const svgOf = (id) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>${SCENES[id]()}</svg>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H } });
  for (const id of ids) {
    const svg = svgOf(id);
    const n = String(id).padStart(2, '0');
    fs.writeFileSync(path.join(TMP, `scene-${n}.svg`), svg);
    await p.setContent(`<body style="margin:0">${svg}</body>`);
    await p.screenshot({ path: path.join(OUT, `scene-${n}.png`) });
  }
  // Contact sheet of the rendered scenes, 5 per row.
  const cell = 360, ch = 640, cols = 5, rows = Math.ceil(ids.length / cols);
  const imgs = ids.map((id, i) => `<image href="scene-${String(id).padStart(2, '0')}.svg" x="${(cols - 1 - (i % cols)) * (cell + 20) + 10}" y="${Math.floor(i / cols) * (ch + 20) + 10}" width="${cell}" height="${ch}"/><rect x="${(cols - 1 - (i % cols)) * (cell + 20) + 10}" y="${Math.floor(i / cols) * (ch + 20) + 10}" width="${cell}" height="${ch}" fill="none" stroke="#C9C5BC" stroke-width="3"/><circle cx="${(cols - 1 - (i % cols)) * (cell + 20) + 10 + cell - 34}" cy="${Math.floor(i / cols) * (ch + 20) + 44}" r="24" fill="#17171C"/><text x="${(cols - 1 - (i % cols)) * (cell + 20) + 10 + cell - 34}" y="${Math.floor(i / cols) * (ch + 20) + 53}" font-family="Cairo" font-weight="700" font-size="26" fill="#fff" text-anchor="middle">${(id).toLocaleString('ar-u-nu-arab')}</text>`).join('');
  const sw = cols * (cell + 20), sh = rows * (ch + 20);
  fs.writeFileSync(path.join(TMP, 'sheet.html'), `<style>@font-face{font-family:Cairo;src:url(${FONT}) format('woff2');font-weight:200 1000}</style><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="${sw}" height="${sh}"><rect width="${sw}" height="${sh}" fill="#F5F3EE"/>${imgs}</svg></body>`);
  await p.setViewportSize({ width: sw, height: sh });
  await p.goto('file://' + path.join(TMP, 'sheet.html'));
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(OUT, 'scenes-sheet.png') });
  await b.close();
  console.log('rendered', ids.join(','));
})();
