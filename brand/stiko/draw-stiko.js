// Stiko, the channel's narrator and hero: full body plus eight facial expressions.
// Writes stiko-sheet.svg and stiko-sheet.png next to this file.
// Run from the repository root: node brand/stiko/draw-stiko.js
// Needs Playwright (pre-installed in the cloud environment).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = __dirname;
const FONT = path.resolve(__dirname, '../../fonts/Cairo-Variable.woff2');
const INK = '#17171C';
const PURPLE = '#7B4AE2';
const PURPLE_DARK = '#5B30C2';
const ORANGE = '#FF6A2B';
const ORANGE_DARK = '#D9521A';
const NAVY = '#2A2F4F';
const NAVY_LIGHT = '#454C78';
const BLUSH = '#FFB8A3';
const TEAR = '#5BB8FF';
const S = `stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"`;
const line = (d, w = 6.5) => `<path d="${d}" fill="none" ${S} stroke-width="${w}"/>`;

const sleeve = (d, color, width = 26) =>
  `<path d="${d}" fill="none" ${S} stroke-width="${width + 14}"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

// Eyes: solid ovals with a highlight. dx/dy shift the gaze, k scales them.
const eye = (cx, { dx = 0, dy = 0, k = 1 } = {}) =>
  `<ellipse cx="${cx + dx}" cy="${16 + dy}" rx="${8 * k}" ry="${12.5 * k}" fill="${INK}"/>` +
  `<circle cx="${cx + dx + 3 * k}" cy="${11 + dy}" r="${3 * k}" fill="#fff"/>`;
const eyes = (o) => eye(-30, o) + eye(30, o);
const blush = (c = BLUSH) => `<ellipse cx="-54" cy="42" rx="11" ry="6.5" fill="${c}"/><ellipse cx="54" cy="42" rx="11" ry="6.5" fill="${c}"/>`;

const FACES = {
  confident: {
    name: 'واثق',
    art: blush() + line('M-46 -6 Q-30 -12 -14 -7 M14 -10 Q30 -22 46 -12') + eyes() + line('M-20 50 Q4 66 26 44'),
  },
  laughing: {
    name: 'يضحك',
    art: blush() + line('M-46 -12 Q-30 -20 -14 -12 M14 -12 Q30 -20 46 -12') +
      line('M-42 22 Q-30 4 -18 22 M18 22 Q30 4 42 22', 7) +
      `<path d="M-30 40 Q0 44 30 40 Q28 84 0 84 Q-28 84 -30 40 Z" fill="${INK}" ${S} stroke-width="6"/>` +
      `<path d="M-14 76 Q0 64 14 76 Q8 82 0 82 Q-8 82 -14 76 Z" fill="#FF7A7A"/>` +
      `<path d="M-24 44 L24 44 L22 52 L-22 52 Z" fill="#fff"/>`,
  },
  surprised: {
    name: 'متفاجئ',
    art: blush() + line('M-48 -12 Q-30 -26 -12 -14 M12 -14 Q30 -26 48 -12') + eyes({ k: 1.15, dy: 2 }) +
      `<ellipse cx="0" cy="60" rx="12" ry="15" fill="${INK}"/>`,
  },
  thinking: {
    name: 'يفكّر',
    art: blush() + line('M-46 -4 Q-30 -8 -14 -6 M14 -14 Q30 -24 46 -14') + eyes({ dx: 6, dy: -4 }) +
      line('M-10 56 Q6 54 22 48') +
      `<circle cx="104" cy="-40" r="7" fill="#fff" ${S} stroke-width="4"/><circle cx="122" cy="-64" r="11" fill="#fff" ${S} stroke-width="4"/>`,
  },
  sad: {
    name: 'حزين',
    art: blush() + line('M-46 -2 Q-32 -4 -16 -14 M16 -14 Q32 -4 46 -2') + eyes({ dy: 3 }) +
      line('M-18 62 Q0 46 18 62') +
      `<path d="M-38 34 Q-44 46 -38 52 Q-32 46 -38 34 Z" fill="${TEAR}" ${S} stroke-width="3.5"/>`,
  },
  angry: {
    name: 'معصّب',
    art: blush('#FF9A87') + line('M-48 -14 L-14 0 M14 0 L48 -14', 7.5) + eyes({ dy: 3 }) +
      `<path d="M-24 50 L24 50 L22 64 L-22 64 Z" fill="#fff" ${S} stroke-width="6"/>` + line('M-23 57 L23 57 M-8 50 L-8 64 M8 50 L8 64', 3.5),
  },
  scared: {
    name: 'خايف',
    art: blush() + line('M-46 -4 Q-32 -8 -16 -18 M16 -18 Q32 -8 46 -4') + eyes({ k: 0.7, dy: 2 }) +
      line('M-24 58 Q-16 50 -8 58 Q0 66 8 58 Q16 50 24 58') +
      `<path d="M66 -14 Q58 2 66 8 Q74 2 66 -14 Z" fill="${TEAR}" ${S} stroke-width="3.5"/>`,
  },
  wink: {
    name: 'يغمز',
    art: blush() + line('M-46 -4 Q-30 -10 -14 -6 M14 -12 Q30 -24 46 -14') +
      line('M-42 18 Q-30 8 -18 18', 7) + eye(30) + line('M-22 46 Q4 72 30 42'),
  },
};

const head = (face) => `
  <circle cx="0" cy="0" r="88" fill="#fff" ${S} stroke-width="8"/>
  <path d="M-85 -36 Q-88 -18 -80 -2 Q-76 -14 -74 -36 Z M85 -36 Q88 -18 80 -2 Q76 -14 74 -36 Z" fill="${INK}"/>
  ${face.art}
  <path d="M-86 -38 C-88 -130 88 -130 86 -38 Q0 -22 -86 -38 Z" fill="${ORANGE}" ${S} stroke-width="8"/>
  <path d="M0 -104 L0 -31 M-46 -88 Q-36 -64 -38 -35 M46 -88 Q36 -64 38 -35" fill="none" stroke="${ORANGE_DARK}" stroke-width="4" stroke-linecap="round"/>
  <path d="M-12 -31 C-60 -46 -132 -50 -166 -32 C-158 -16 -104 -12 -46 -20 C-30 -22 -18 -26 -12 -31 Z" fill="${ORANGE_DARK}" ${S} stroke-width="7"/>
  <circle cx="0" cy="-106" r="7" fill="${ORANGE}" ${S} stroke-width="5"/>`;

const torso = () => `
  <path d="M-58 98 C-64 150 -66 190 -62 236 L62 236 C66 190 64 150 58 98 Z" fill="${PURPLE}" ${S} stroke-width="8"/>
  <path d="M-24 100 L24 100 L28 236 L-28 236 Z" fill="#fff" ${S} stroke-width="6"/>
  <circle cx="0" cy="164" r="13" fill="${ORANGE}" ${S} stroke-width="4.5"/>
  <path d="M-4 157 L7 164 L-4 171 Z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
  <path d="M-62 220 L-27 220 M27 220 L62 220" ${S} stroke-width="5"/>
  <ellipse cx="0" cy="94" rx="62" ry="22" fill="${PURPLE_DARK}" ${S} stroke-width="7"/>
  <path d="M-33 106 L-35 144 M33 106 L35 144" fill="none" ${S} stroke-width="10"/>
  <path d="M-33 106 L-35 144 M33 106 L35 144" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>`;

const shoe = (m) => `<g transform="scale(${m} 1) translate(-6 0)">
  <path d="M-66 362 Q-70 334 -38 336 L-12 338 Q2 344 -2 362 Z" fill="#fff" ${S} stroke-width="7"/>
  <path d="M-67 352 L-1 352 L-2 362 L-66 362 Z" fill="${ORANGE}" ${S} stroke-width="6"/>
  <path d="M-30 340 L-24 348 M-20 339 L-15 347" fill="none" ${S} stroke-width="4"/>
</g>`;

function fullBody(face = FACES.confident) {
  return `
  <path d="M-56 226 L56 226 L50 342 L12 342 L5 266 L-5 266 L-12 342 L-50 342 Z" fill="${NAVY}" ${S} stroke-width="7"/>
  <path d="M-51 326 L-12 326 M12 326 L51 326" ${S} stroke-width="5"/>
  <path d="M-50 328 L-13 328 L-12 341 L-50 341 Z M13 328 L50 328 L50 341 L12 341 Z" fill="${NAVY_LIGHT}"/>
  ${shoe(1)}${shoe(-1)}
  ${sleeve('M50 114 Q100 112 104 60', PURPLE)}
  <path d="M90 74 L118 74" ${S} stroke-width="11"/>
  <circle cx="104" cy="74" r="6" fill="${ORANGE}" ${S} stroke-width="3.5"/>
  <circle cx="104" cy="46" r="15" fill="#fff" ${S} stroke-width="7"/>
  ${torso()}
  ${sleeve('M-52 116 Q-98 192 -46 244', PURPLE)}
  <path d="M-68 240 Q-46 256 -24 240" fill="none" ${S} stroke-width="5"/>
  <path d="M26 246 Q40 256 54 244" fill="none" ${S} stroke-width="5"/>
  ${head(face)}`;
}

// Head and shoulders, cut off cleanly below the chest.
const bust = (face, id) => `
  <clipPath id="cut${id}"><rect x="-200" y="-200" width="400" height="345"/></clipPath>
  <g clip-path="url(#cut${id})">${torso()}</g>
  ${head(face)}`;

const label = (x, y, text, size = 34) =>
  `<text x="${x}" y="${y}" font-family="Cairo" font-weight="700" font-size="${size}" fill="${INK}" text-anchor="middle" direction="rtl">${text}</text>`;

const W = 2200, H = 1080;
const order = ['confident', 'laughing', 'surprised', 'thinking', 'sad', 'angry', 'scared', 'wink'];
const colX = [1440, 1080, 720, 360];
const rowY = [320, 780];
let grid = '';
order.forEach((key, i) => {
  const x = colX[i % 4], y = rowY[Math.floor(i / 4)];
  grid += `<g transform="translate(${x + 30} ${y}) scale(1.1)">${bust(FACES[key], i)}</g>`;
  grid += label(x + 30, y + 205, FACES[key].name, 32);
});

const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="#fff"/>
${label(1100, 72, 'ستيكو · الراوي وتعابير وجهه', 44)}
<g transform="translate(1905 330) scale(1.42)">${fullBody()}</g>
${label(1905, 985, 'ستيكو', 40)}
<path d="M1620 150 L1620 1010" stroke="#E4E0D6" stroke-width="4" stroke-linecap="round"/>
${grid}
</svg>`;

fs.writeFileSync(`${OUT}/stiko-sheet.svg`, sheet);
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.2 });
  const font = `@font-face{font-family:Cairo;src:url(file://${FONT}) format('woff2');font-weight:200 1000}`;
  await page.setContent(`<html><head><style>${font} body{margin:0}</style></head><body>${sheet}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/stiko-sheet.png` });
  await browser.close();
  console.log('done');
})();
