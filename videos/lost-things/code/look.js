// The look of the video, one picture of 1080x1920: grandmother at the door. Usage: node look.js OUT.png
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { C, S, line, stiko, faceWith, sleeve, hand } = require('../../karak-power/code/lib');
const W = 1080, H = 1920, INK = C.INK, rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const put = (x, y, s, r, b, f = '') => `<g ${f ? `filter="url(#${f})"` : ''}><g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${b}</g></g>`;
const st = (w = 8) => `${S} stroke-width="${w}"`;
// ---------- lost things ----------
const P = {
  pencil: `<path d="M-70 -13 H48 L78 0 L48 13 H-70 Z" fill="#F2B632" ${st(6)}/><path d="M48 -13 L78 0 L48 13 Z" fill="#F3DDB8" ${st(5)}/><path d="M66 -5 L78 0 L66 5 Z" fill="${INK}"/><rect x="-86" y="-13" width="20" height="26" rx="6" fill="#E77E8D" ${st(6)}/>`,
  sock: `<path d="M-26 -70 H26 V4 Q28 20 52 28 Q74 38 66 58 Q58 72 30 70 Q-28 66 -28 14 Z" fill="#E8573C" ${st(7)}/><path d="M-26 -70 H26 V-48 H-26 Z" fill="#fff" ${st(6)}/><path d="M-26 -26 H26 M-27 -4 H26" stroke="#fff" stroke-width="10"/>`,
  ball: `<circle r="62" fill="#F4F1EA" ${st(8)}/><path d="M0 -26 L25 -8 L15 21 H-15 L-25 -8 Z" fill="${INK}"/><path d="M0 -26 V-60 M25 -8 L58 -20 M15 21 L36 50 M-15 21 L-36 50 M-25 -8 L-58 -20" ${st(6)}/>`,
  key: `<circle cx="-36" r="28" fill="none" ${st(30)}/><circle cx="-36" r="28" fill="none" stroke="#E0B040" stroke-width="16"/><path d="M-6 0 H66 M46 0 V24 M64 0 V20" ${st(28)} stroke-linecap="round"/><path d="M-6 0 H66 M46 0 V22 M64 0 V18" stroke="#E0B040" stroke-width="14" stroke-linecap="round"/>`,
  remote: `<rect x="-26" y="-72" width="52" height="144" rx="16" fill="#4A4F68" ${st(7)}/><circle cy="-46" r="9" fill="#E8573C"/>${[-14, 8, 30, 50].map((y) => `<circle cx="-10" cy="${y}" r="6" fill="#C9CEDC"/><circle cx="10" cy="${y}" r="6" fill="#C9CEDC"/>`).join('')}`,
  note: `<rect x="-78" y="-40" width="156" height="80" rx="8" fill="#6FBF8B" ${st(7)}/><rect x="-62" y="-26" width="124" height="52" rx="5" fill="none" stroke="#3C8A5B" stroke-width="5"/><circle r="22" fill="#CFEBD5"/><text y="12" font-size="32" font-weight="900" text-anchor="middle" fill="#2E6E46">٥٠</text>`,
  book: `<rect x="-60" y="-76" width="120" height="152" rx="8" fill="#3E7CC4" ${st(8)}/><path d="M-42 -76 V76" ${st(6)}/><rect x="-24" y="-44" width="66" height="34" rx="5" fill="#fff"/>`,
  shoe: `<path d="M-70 -34 Q-46 -26 -30 -42 L30 -4 Q72 4 74 28 H-72 Z" fill="#37B5A6" ${st(7)}/><path d="M-74 26 H76 V42 H-74 Z" fill="#fff" ${st(6)}/><path d="M-14 -30 L-26 -14 M6 -18 L-6 -2" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
  bear: `<circle cx="-40" cy="-46" r="22" fill="#B9793F" ${st(7)}/><circle cx="40" cy="-46" r="22" fill="#B9793F" ${st(7)}/><ellipse cy="74" rx="56" ry="54" fill="#B9793F" ${st(8)}/><circle r="58" fill="#C98A4D" ${st(8)}/><ellipse cy="18" rx="26" ry="20" fill="#F0D3A8"/><circle cx="-20" cy="-8" r="7" fill="${INK}"/><circle cx="20" cy="-8" r="7" fill="${INK}"/><path d="M-8 10 H8 L0 20 Z" fill="${INK}"/><ellipse cy="82" rx="30" ry="30" fill="#F0D3A8"/>`,
  buds: `<path d="M-52 10 Q-52 -62 0 -62 Q52 -62 52 10" fill="none" ${st(24)}/><path d="M-52 10 Q-52 -62 0 -62 Q52 -62 52 10" fill="none" stroke="#7D5BD6" stroke-width="11"/><rect x="-70" y="0" width="36" height="58" rx="16" fill="#7D5BD6" ${st(7)}/><rect x="34" y="0" width="36" height="58" rx="16" fill="#7D5BD6" ${st(7)}/>`,
};
const kinds = Object.keys(P);
// A heap: things stacked under a line, from the back to the front.
const heap = (seed, x0, x1, top, n) => { const r = rng(seed), a = Array.from({ length: n }, (_, i) => { const x = x0 + (x1 - x0) * r(), t = top(x); return [x, t + (1720 - t) * ((i + r()) / n), kinds[(i * 7 + Math.floor(r() * 3)) % kinds.length], r() * 360, .95 + r() * .4]; }).sort((p, q) => p[1] - q[1]); return a.map(([x, y, k, d, s]) => put(x.toFixed(0), y.toFixed(0), s.toFixed(2), k === 'bear' ? d / 9 - 20 : d.toFixed(0), P[k])).join(''); };
// ---------- grandmother ----------
const flower = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cy="-9" rx="6" ry="9" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="5" fill="#FFE08A"/></g>`;
const granny = `<path d="M-60 92 Q-112 230 -120 392 Q0 424 120 392 Q112 230 60 92 Z" fill="#A83E68" ${st(9)}/>` +
  [[-60, 210, 1.1], [58, 190, 1], [-78, 300, 1.3], [-8, 330, 1.2], [74, 290, 1.2], [-44, 366, 1], [40, 372, 1.1]].map(([x, y, s], i) => flower(x, y, s, i % 2 ? '#F6B7C8' : '#F7D08A')).join('') +
  `<path d="M-22 104 L0 250 L22 104 Z" fill="#E8B64A" ${st(5)}/><path d="M0 128 V228" stroke="#A8742A" stroke-width="5" stroke-dasharray="7 9"/><path d="M-119 376 Q0 408 119 376" fill="none" stroke="#E8B64A" stroke-width="10"/>` +
  sleeve('M-58 124 Q-122 170 -150 132', '#A83E68', 34) + hand(-156, 122) + sleeve('M58 124 Q122 170 150 132', '#A83E68', 34) + hand(156, 122) +
  `<path d="M-100 20 C-122 -138 122 -138 100 20 Q118 96 70 142 Q0 176 -70 142 Q-118 96 -100 20 Z" fill="#2F3350" ${st(9)}/><ellipse cx="0" cy="10" rx="74" ry="80" fill="#fff" ${st(7)}/><path d="M-72 -14 Q-44 -66 0 -66 Q44 -66 72 -14 Q40 -44 0 -44 Q-40 -44 -72 -14 Z" fill="#D9DCE6" ${st(5)}/>` +
  line('M-44 18 Q-31 4 -18 18 M18 18 Q31 4 44 18', 7) + `<g fill="none" stroke="#C78A2C" stroke-width="6"><circle cx="-31" cy="14" r="23"/><circle cx="31" cy="14" r="23"/><path d="M-8 12 Q0 6 8 12"/></g>` + line('M-22 50 Q0 72 22 50', 7) + line('M-56 44 q-6 6 -4 14 M56 44 q6 6 4 14', 4) + `<ellipse cx="-46" cy="46" rx="11" ry="7" fill="#F7A9A0"/><ellipse cx="46" cy="46" rx="11" ry="7" fill="#F7A9A0"/>`;
// ---------- the room ----------
const DX = 600, DT = 560, DB = 1330, DW = 230; // the doorway
const defs = `<defs>
<linearGradient id="wall" x2="0" y2="1"><stop stop-color="#1A1B3C"/><stop offset="1" stop-color="#3B2C55"/></linearGradient>
<linearGradient id="floor" x2="0" y2="1"><stop stop-color="#6B4150"/><stop offset="1" stop-color="#241A33"/></linearGradient>
<radialGradient id="out" cy=".45" r=".75"><stop stop-color="#FFFBE6"/><stop offset=".45" stop-color="#FFDF8E"/><stop offset="1" stop-color="#F39A3C"/></radialGradient>
<radialGradient id="glow"><stop stop-color="#FFD37A" stop-opacity=".85"/><stop offset=".4" stop-color="#FFB24F" stop-opacity=".32"/><stop offset="1" stop-color="#FF9A3C" stop-opacity="0"/></radialGradient>
<linearGradient id="low" x2="0" y2="1"><stop stop-color="#1A1433" stop-opacity="0"/><stop offset="1" stop-color="#1A1433" stop-opacity=".7"/></linearGradient>
<linearGradient id="beam" x2="0" y2="1"><stop stop-color="#FFE3A0" stop-opacity=".95"/><stop offset="1" stop-color="#FFC364" stop-opacity="0"/></linearGradient>
<radialGradient id="dark" gradientUnits="userSpaceOnUse" cx="${DX}" cy="1000" r="1080"><stop offset=".18" stop-color="#fff"/><stop offset=".5" stop-color="#A58CB8"/><stop offset="1" stop-color="#3D3568"/></radialGradient>
<filter id="b6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter><filter id="b30" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26"/></filter>
${[['rimR', -12, 2, 15], ['rimL', 12, 2, -15], ['rimT', 0, 10, 0]].map(([id, dx, dy, sh]) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feOffset in="SourceAlpha" dx="${sh}" dy="-3" result="so"/><feFlood flood-color="#8F86C4"/><feComposite in2="so" operator="out"/><feComposite in2="SourceAlpha" operator="in" result="sh"/><feBlend in="sh" in2="SourceGraphic" mode="multiply" result="lit"/><feMorphology in="SourceAlpha" operator="erode" radius="7" result="in"/><feOffset in="in" dx="${dx}" dy="${dy}" result="o"/><feFlood flood-color="#FFD98C" flood-opacity=".9"/><feComposite in2="in" operator="in"/><feComposite in2="o" operator="out" result="l"/><feMerge><feMergeNode in="lit"/><feMergeNode in="l"/></feMerge></filter>`).join('')}
</defs>`;
const room = `<rect width="${W}" height="1330" fill="url(#wall)"/>` + Array.from({ length: 9 }, (_, i) => `<path d="M${i * 135} 0 V1330" stroke="#fff" stroke-opacity=".035" stroke-width="54"/>`).join('') + `<rect y="${DB}" width="${W}" height="600" fill="url(#floor)"/><rect y="${DB - 40}" width="${W}" height="42" fill="#4A3560" ${st(8)}/>` +
  // a clock at midnight, and an old picture of the two of them
  put(620, 290, 1, -3, `<rect x="-150" y="-115" width="300" height="230" rx="10" fill="#A8743A" ${st(10)}/><clipPath id="pic"><rect x="-124" y="-89" width="248" height="178"/></clipPath><g clip-path="url(#pic)"><rect x="-124" y="-89" width="248" height="178" fill="#F2DDB0"/>${put(-34, -14, .5, 0, granny)}${put(62, 32, .42, 0, stiko({ pose: 'down', face: 'laughing', mute: true }))}</g><rect x="-124" y="-89" width="248" height="178" fill="none" ${st(7)}/>`) +
  put(205, 560, 1, 0, `<circle r="92" fill="#F4EBD6" ${st(12)}/>${[0, 90, 180, 270].map((a) => `<path d="M0 -76 V-60" ${st(9)} transform="rotate(${a})"/>`).join('')}<path d="M0 0 V-46" ${st(12)} stroke-linecap="round"/><path d="M0 0 V-64" ${st(7)} stroke-linecap="round" transform="rotate(4)"/><circle r="8" fill="${INK}"/>`) +
  `<rect x="${DX - DW - 34}" y="${DT - 34}" width="${DW * 2 + 68}" height="${DB - DT + 34}" fill="#7A4A34" ${st(11)}/><rect x="${DX - DW}" y="${DT}" width="${DW * 2}" height="${DB - DT}" fill="url(#out)" ${st(9)}/>` +
  // the open door, on the right
  `<path d="M${DX + DW} ${DT} L${DX + DW + 150} ${DT - 60} V${DB + 96} L${DX + DW} ${DB} Z" fill="#8E5638" ${st(11)}/><path d="M${DX + DW + 28} ${DT + 50} L${DX + DW + 122} ${DT + 16} V${DT + 330} L${DX + DW + 28} ${DT + 334} Z M${DX + DW + 28} ${DT + 420} L${DX + DW + 122} ${DT + 424} V${DB + 20} L${DX + DW + 28} ${DB - 40} Z" fill="#74432B" ${st(6)}/><circle cx="${DX + DW + 126}" cy="${DT + 390}" r="17" fill="#E8B64A" ${st(6)}/>`;
const beams = `<g style="mix-blend-mode:screen"><path d="M${DX - DW} ${DB} H${DX + DW} L${DX + 560} 1920 H${DX - 640} Z" fill="url(#beam)" filter="url(#b6)"/>${[-1, -.45, .1, .62].map((k) => `<path d="M${DX + k * 150} 880 L${DX + k * 1100 - 90} 1920 h190 Z" fill="#FFDD96" opacity=".13" filter="url(#b6)"/>`).join('')}<circle cx="${DX}" cy="930" r="820" fill="url(#glow)"/></g>`;
const r = rng(21), dust = Array.from({ length: 70 }, () => { const a = r(), x = DX + (r() - .5) * (500 + 900 * a), y = 480 + a * 1250; return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.5 + r() * 5).toFixed(1)}" fill="#FFEFC2" opacity="${(.35 + r() * .6).toFixed(2)}"/>`; }).join('');
const L = `<g filter="url(#rimR)">${heap(5, -30, 330, (x) => 830 + x * 1.35, 60)}</g>`, Rr = `<g filter="url(#rimL)">${heap(12, 860, 1110, (x) => 1700 - (x - 760) * 2.1, 40)}</g>`;
const me = stiko({ pose: 'down', face: 'surprised', turn: .75, mute: true });
const scene = room + L + Rr + `<rect width="${W}" height="${H}" fill="url(#dark)" style="mix-blend-mode:multiply"/>` + beams + `<ellipse cx="${DX + 52}" cy="1338" rx="150" ry="20" fill="#7A3B2A" opacity=".55" filter="url(#b6)"/>` + put(DX + 52, 925, 1.03, 0, granny, 'rimT') + `<circle cx="${DX + 52}" cy="800" r="330" fill="url(#glow)" opacity=".38" style="mix-blend-mode:screen"/>` +
  `<ellipse cx="270" cy="1716" rx="190" ry="30" fill="#140E22" opacity=".6" filter="url(#b6)"/>` + put(285, 1160, 1.52, 0, me, 'rimR') +
  // close to the camera, out of focus
  `<g filter="url(#b6)" opacity=".95">${put(930, 1800, 2.5, 18, P.bear)}${put(90, 1850, 2.4, -20, P.ball)}${put(660, 1890, 2.1, 24, P.shoe)}</g><rect y="1480" width="${W}" height="440" fill="url(#low)"/>` + dust;
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }), font = fs.readFileSync(path.resolve(__dirname, '../../../fonts/Cairo-Variable.woff2')).toString('base64');
  await p.setContent(`<style>@font-face{font-family:Cairo;src:url(data:font/woff2;base64,${font})}*{margin:0}text{font-family:Cairo}</style><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" direction="rtl">${defs}${scene}</svg>`);
  await p.evaluate(() => document.fonts.load('900 40px Cairo', 'ا')); await p.screenshot({ path: process.argv[2] }); await b.close(); })();
