// The Short's thumbnails: midnight, a shut door, light under it and someone standing behind. Usage: node draw-short-thumbnail.js WIDE.png TALL.png
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { put, txt, glow, stiko, DEFS, line } = require('./kit'), { leaf, hands, D } = require('./sets');
const b64 = (f) => fs.readFileSync(path.resolve(__dirname, f)).toString('base64');
const page = (W, H, scale, [dx, dy, z], over) => {
  const svg = (b, w = W, h = H) => `<svg style="position:absolute;left:0;top:0;overflow:visible" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" direction="rtl">${b}</svg>`, div = (bg, m) => `<div style="position:absolute;inset:0;background:${bg};mix-blend-mode:${m}"></div>`;
  const X = (x) => dx + (x - 960) * z, Y = (y) => dy + (y - 880) * z, fx = X(960), fy = Y(885);
  // Light spills from under the door over the floor; two feet cut long shadows in it.
  const ray = (a, b, c, d, f) => `<path d="M${X(a)} ${fy} L${X(b)} ${fy} L${X(d)} ${Y(1240)} L${X(c)} ${Y(1240)} Z" fill="${f}"/>`, foot = (s) => ray(960 + s * 58 - 32, 960 + s * 58 + 32, 960 + s * 150 - 74, 960 + s * 150 + 74, '#1B1030');
  return `<style>@font-face{font-family:Cairo;src:url(data:font/woff2;base64,${b64('../../../fonts/Cairo-Variable.woff2')})}*{margin:0}body{overflow:hidden;background:#1b1838}text{font-family:Cairo}</style><div style="position:absolute;width:${W}px;height:${H}px;transform-origin:0 0;transform:scale(${scale});overflow:hidden"><div style="position:absolute;width:1920px;height:1080px;transform-origin:0 0;transform:translate(${dx}px,${dy}px) scale(${z}) translate(-960px,-880px)"><img style="position:absolute;left:-240px;top:-135px;width:2400px" src="data:image/png;base64,${b64('plates/room.png')}">${svg(hands([11, 58]) + leaf(0), 1920, 1080)}</div>` +
    div(`radial-gradient(circle at ${fx}px ${fy}px,#FFE2B0 0,#C58A8E ${340 * z}px,#5A4A9C ${760 * z}px,#2A2362 ${1250 * z}px)`, 'multiply') +
    svg(`<defs><linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1B8"/><stop offset="1" stop-color="#FFB648" stop-opacity="0"/></linearGradient></defs>` + DEFS + ray(D.x, D.x + D.w, D.x - 200, D.x + D.w + 200, 'url(#spill)') + `<g opacity=".88">${foot(-1)}${foot(1)}</g><rect x="${X(D.x + 4)}" y="${Y(868)}" width="${(D.w - 8) * z}" height="${20 * z}" fill="#FFF6CF"/>` + [-58, 58].map((x) => `<rect x="${X(960 + x - 32)}" y="${Y(866)}" width="${64 * z}" height="${24 * z}" rx="${8 * z}" fill="#1B1030"/>`).join('') + glow(fx, fy, 460 * z, .75) + over) + `</div>`;
};
const boy = (x, y, s) => glow(x + 60, y, 260 * s, .5) + put(x, y, s, 0, stiko({ turn: .8, face: 'surprised', pose: 'shrug' }), 'rR'), A = '#FFD93B', q = (x, y, n, s, c = A) => txt(x, y, n, s, c, 46);
(async () => {
  const b = await chromium.launch();
  for (const [out, w, h, html] of [
    [process.argv[2], 1280, 720, page(1920, 1080, 2 / 3, [1335, 900, 1.12], boy(450, 850, 2.1) + q(500, 215, 210, 'مين ورا', '#fff') + q(500, 455, 250, 'الباب؟'))],
    [process.argv[3], 1080, 1920, page(1080, 1920, 1, [725, 1460, 1.6], boy(275, 1610, 1.9) + q(540, 170, 156, 'مين ورا الباب؟'))]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(html); await p.evaluate(() => Promise.all([document.fonts.load('900 40px Cairo', 'ا'), ...[...document.images].map((i) => i.decode())])); await p.screenshot({ path: out });
  }
  await b.close();
})();
