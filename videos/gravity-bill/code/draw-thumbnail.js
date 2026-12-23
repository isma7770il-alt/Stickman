// The episode's thumbnail (1280x720) and the Short's cover (1080x1920).
// Usage: node draw-thumbnail.js OUT.png        node draw-thumbnail.js OUT.png tall
//        node draw-thumbnail.js OUT.png short     1280x720 for the Short in YouTube Studio
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { C, S, W, H, line, stiko, put, txt, duck, rect, noura, night, DEFS, rng } = require('./film-kit');
const { FACES, FACE_PARTS } = require('../../karak-power/code/lib');
const b64 = (f) => fs.readFileSync(path.resolve(__dirname, f)).toString('base64'), [out, shape] = process.argv.slice(2);
const MX = 1330, MY = 440, R = 520;
// The falling moon, red hot, with the air burning around it.
const fire = [1.5, 1.32, 1.17].map((k, i) => `<circle cx="${MX}" cy="${MY}" r="${R * k}" fill="${['#7A1F3A', '#C23A2E', '#F08A2C'][i]}" opacity="${[.45, .6, .85][i]}"/>`).join('');
const moon = `<clipPath id="disc"><circle cx="${MX}" cy="${MY}" r="${R}"/></clipPath><g clip-path="url(#disc)">${night(0, R, { x: MX, y: MY })}<circle cx="${MX}" cy="${MY}" r="${R}" fill="url(#hot)" style="mix-blend-mode:multiply"/></g><circle cx="${MX}" cy="${MY}" r="${R}" fill="none" ${S} stroke-width="14"/>`;
const r = rng(9), streaks = Array.from({ length: 26 }, () => { const x = r() * W, y = r() * 760, l = 60 + r() * 130; return `<path d="M${x} ${y} v${l}" stroke="#FFD9A0" stroke-width="${5 + r() * 6}" stroke-linecap="round" opacity=".55"/>`; }).join('');
// Terrified: the same eyes, wide open, and a scream.
const eye = (x) => `<ellipse cx="${x}" cy="12" rx="14" ry="20" fill="${C.INK}"/><circle cx="${x + 5}" cy="4" r="5.5" fill="#fff"/>`;
FACE_PARTS.scream = [line('M-54 -14 Q-40 -18 -20 -34 M20 -34 Q40 -18 54 -14', 8) + eye(-32) + eye(32), `<path d="M-27 56 Q-25 36 0 36 Q25 36 27 56 Q27 82 0 82 Q-27 82 -27 56 Z" fill="${C.INK}" ${S} stroke-width="5"/><path d="M-16 72 Q0 58 16 72 Q8 81 0 81 Q-8 81 -16 72 Z" fill="#FF7A7A"/>`]; FACES.scream = FACE_PARTS.scream.join('');
const sweat = [[-138, -72, -40], [112, -104, 32]].map(([x, y, a]) => put(x, y, 1.3, a, `<path d="M0 -22 Q18 4 0 14 Q-18 4 0 -22 Z" fill="#8ED3F2" ${S} stroke-width="5"/>`)).join('');
const hero = put(1345, 285, 1.78, 0, stiko({ pose: 'armsUp', face: 'scream', mute: true }) + sweat);
const alert = put(455, 735, 1, 0, rect(-390, -88, 780, 176, 44, '#fff', 14) + rect(238, -58, 116, 116, 28, '#E23B2E', 9) + txt(296, 40, 112, '!', '#fff') + txt(-76, 24, 76, 'انتهى اشتراكك', C.INK));
const title = put(490, 285, 1, 0, txt(0, 0, 205, 'الجاذبية', '#fff', 46) + txt(0, 245, 198, 'انقطعت؟!', '#FFD43B', 46));
// A car that left the road, seen from the side.
const wheel = (x) => `<circle cx="${x}" cy="62" r="36" fill="${C.INK}"/><circle cx="${x}" cy="62" r="15" fill="#D9DCE2"/>`;
const car = `<path d="M-96 -20 L-62 -88 Q-56 -98 -42 -98 H48 Q62 -98 70 -88 L108 -20 Z" fill="#2FB5A8" ${S} stroke-width="12"/><path d="M-66 -24 L-42 -74 H-4 V-24 Z M16 -74 H46 L74 -24 H16 Z" fill="#CFF1F5" ${S} stroke-width="7"/>` + rect(-172, -28, 344, 90, 34, '#2FB5A8', 12) + rect(146, -8, 24, 26, 8, '#FFE27A', 6) + rect(-170, -8, 20, 26, 8, '#E23B2E', 6) + wheel(-96) + wheel(96);
// Everyone flies up; the duck never turns over (it matters in the story).
const flying = put(1775, 190, .78, 0, noura({ face: 'chatter', hL: [-120, -20], hR: [120, -30] })) + put(1000, 840, 1.2, 0, duck) + put(1690, 740, 1.05, -14, car);
// The same picture for a phone held upright. The words stay clear of the buttons YouTube puts at the bottom and on the right.
const tall = `<g transform="translate(${540 - MX * 1.02} ${1010 - MY * 1.02}) scale(1.02)">${fire}${moon}</g>` + Array.from({ length: 22 }, () => `<path d="M${r() * 1080} ${r() * 1500} v${70 + r() * 150}" stroke="#FFD9A0" stroke-width="${5 + r() * 6}" stroke-linecap="round" opacity=".55"/>`).join('');
const tallFront = put(540, 860, 1.85, 0, stiko({ pose: 'armsUp', face: 'scream', mute: true }) + sweat) + put(925, 730, .76, 0, noura({ face: 'chatter', hL: [-120, -20], hR: [120, -30] })) + put(165, 1330, 1.2, 0, duck) + put(880, 1340, .92, -14, car) +
  put(540, 290, 1, 0, txt(0, 0, 218, 'الجاذبية', '#fff', 48) + txt(0, 250, 212, 'انقطعت؟!', '#FFD43B', 48));
// The Short's own picture in YouTube Studio: all of this, because of a duck?
const shortFront = put(1390, 400, 2.2, 0, stiko({ pose: 'pointBack', face: 'scream', mute: true, arms: { R: { s: [50, 114], c: [104, 86], h: [118, 8], back: true } } }) + sweat) + put(1748, 800, .8, -14, car) +
  put(420, 830, 2.45, 0, duck) + put(850, 890, 1, 0, `<circle r="122" fill="#E23B2E" ${S} stroke-width="14"/>` + txt(0, 14, 138, '٥') + txt(0, 74, 56, 'ريالات')) + put(480, 250, 1, 0, txt(0, 0, 205, 'كل هذا', '#fff', 46) + txt(5, 235, 164, 'عشان بطة؟!', '#FFD43B', 44));
(async () => { const T = shape === 'tall', w = T ? 1080 : 1280, h = T ? 1920 : 720, b = await chromium.launch(), p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }), L = `position:absolute;left:0;top:0;width:${w}px;height:${h}px`, svg = (x) => `<svg style="${L}" viewBox="0 0 ${T ? w : W} ${T ? h : H}" direction="rtl">${x}</svg>`;
  await p.setContent(`<style>@font-face{font-family:Cairo;src:url(data:font/woff2;base64,${b64('../../../fonts/Cairo-Variable.woff2')})}*{margin:0}body{overflow:hidden}text{font-family:Cairo}</style>` +
    svg(`<defs><radialGradient id="hot"><stop offset=".35" stop-color="#FF8A4A"/><stop offset="1" stop-color="#D8321F"/></radialGradient><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#12103A"/><stop offset=".7" stop-color="#3A1B52"/><stop offset="1" stop-color="#8A2B45"/></linearGradient></defs><rect width="${W}" height="${T ? h : H}" fill="url(#sky)"/>${T ? tall : fire + moon + streaks}`) +
    `<img style="${L};top:${T ? 420 : 122}px" src="data:image/png;base64,${b64(`places-${T ? 'tall' : 'wide'}/moon.png`)}">` + svg(DEFS + (T ? tallFront : shape === 'short' ? shortFront : flying + hero + title + alert)));
  await p.evaluate(() => Promise.all([document.fonts.load('900 40px Cairo', 'ا'), ...[...document.images].map((i) => i.decode())])); await p.screenshot({ path: out }); await b.close(); })();
