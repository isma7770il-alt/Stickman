// Drawing kit for the "snow in summer" scenes: Stiko in poses, extras and props.
// All Stiko coordinates use his own units: origin at the head center, head radius 88.
const C = {
  INK: '#17171C', PURPLE: '#7B4AE2', PURPLE_DARK: '#5B30C2', ORANGE: '#FF6A2B', ORANGE_DARK: '#D9521A',
  NAVY: '#2A2F4F', NAVY_LIGHT: '#454C78', BLUSH: '#FFB8A3', TEAR: '#5BB8FF', SNOW: '#EAF5FF', SNOW_EDGE: '#9CC8EE',
  SUN: '#FFC93C', RED: '#E8453C', SAND: '#E2B66C', SAND_DARK: '#C9974C', GRAY: '#D8D4CC', TEA: '#B9763A',
};
const S = `stroke="${C.INK}" stroke-linecap="round" stroke-linejoin="round"`;
const line = (d, w = 6.5, color = C.INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const g = (t, body) => `<g transform="${t}">${body}</g>`;

// ---------- faces ----------
const eye = (cx, { dx = 0, dy = 0, k = 1 } = {}) =>
  `<ellipse cx="${cx + dx}" cy="${16 + dy}" rx="${8 * k}" ry="${12.5 * k}" fill="${C.INK}"/>` +
  `<circle cx="${cx + dx + 3 * k}" cy="${11 + dy}" r="${3 * k}" fill="#fff"/>`;
const eyes = (o) => eye(-30, o) + eye(30, o);
const lids = () => [-30, 30].map((x) => `<path d="M${x - 12} 15 L${x + 12} 15 L${x + 12} -2 L${x - 12} -2 Z" fill="#fff"/>` + line(`M${x - 11} 15 L${x + 11} 15`, 5)).join('');
const blush = (c = C.BLUSH) => `<ellipse cx="-54" cy="42" rx="11" ry="6.5" fill="${c}"/><ellipse cx="54" cy="42" rx="11" ry="6.5" fill="${c}"/>`;
const drop = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`, `<path d="M0 -14 Q-8 2 0 8 Q8 2 0 -14 Z" fill="${C.TEAR}" ${S} stroke-width="3.5"/>`);

// Each face is [top, mouth, after]: the mouth is kept apart so it can move while Stiko talks.
const FACE_PARTS = {
  confident: [blush() + line('M-46 -6 Q-30 -12 -14 -7 M14 -10 Q30 -22 46 -12') + eyes(), line('M-20 50 Q4 66 26 44')],
  laughing: [blush() + line('M-46 -12 Q-30 -20 -14 -12 M14 -12 Q30 -20 46 -12') + line('M-42 22 Q-30 4 -18 22 M18 22 Q30 4 42 22', 7),
    `<path d="M-30 40 Q0 44 30 40 Q28 84 0 84 Q-28 84 -30 40 Z" fill="${C.INK}" ${S} stroke-width="6"/>` +
    `<path d="M-14 76 Q0 64 14 76 Q8 82 0 82 Q-8 82 -14 76 Z" fill="#FF7A7A"/><path d="M-24 44 L24 44 L22 52 L-22 52 Z" fill="#fff"/>`],
  surprised: [blush() + line('M-48 -12 Q-30 -26 -12 -14 M12 -14 Q30 -26 48 -12') + eyes({ k: 1.15, dy: 2 }), `<ellipse cx="0" cy="60" rx="12" ry="15" fill="${C.INK}"/>`],
  crossEyed: [blush() + line('M-48 -12 Q-30 -26 -12 -14 M12 -14 Q30 -26 48 -12') + eye(-30, { dx: 6, dy: 5 }) + eye(30, { dx: -6, dy: 5 }), `<ellipse cx="0" cy="62" rx="8" ry="10" fill="${C.INK}"/>`],
  hot: [blush('#FF9A87') + line('M-46 -4 Q-30 -10 -14 -8 M14 -8 Q30 -10 46 -4') + eyes({ dy: 2 }) + lids(),
    `<ellipse cx="0" cy="58" rx="17" ry="11" fill="${C.INK}"/><path d="M-9 62 Q0 74 9 62 Z" fill="#FF7A7A"/>`, drop(76, -8) + drop(-72, 6, 0.8)],
  deadpan: [blush() + line('M-46 -4 L-14 -4 M14 -4 L46 -4') + eyes({ dy: 2 }) + lids(), line('M-16 56 L16 56')],
  proud: [blush() + line('M-46 -10 Q-30 -18 -14 -10 M14 -10 Q30 -18 46 -10') + line('M-42 20 Q-30 4 -18 20 M18 20 Q30 4 42 20', 7), line('M-24 44 Q0 70 24 44')],
  sad: [blush() + line('M-46 -2 Q-32 -4 -16 -14 M16 -14 Q32 -4 46 -2') + eyes({ dy: 3 }), line('M-18 62 Q0 46 18 62'), drop(-38, 44, 0.9)],
  worried: [blush() + line('M-46 -2 Q-32 -4 -16 -14 M16 -14 Q32 -4 46 -2') + eyes({ k: 0.75, dy: 2 }), line('M-24 58 Q-16 50 -8 58 Q0 66 8 58 Q16 50 24 58')],
  chatter: [blush() + line('M-46 -2 Q-32 -4 -16 -14 M16 -14 Q32 -4 46 -2') + eyes({ k: 0.85, dy: 2 }),
    `<path d="M-22 48 L22 48 L20 64 L-20 64 Z" fill="#fff" ${S} stroke-width="5.5"/>` + line('M-21 56 L21 56 M-7 48 L-7 64 M7 48 L7 64', 3.5)],
  blink: [blush() + line('M-46 -6 Q-30 -12 -14 -7 M14 -7 Q30 -12 46 -6') + line('M-42 18 Q-30 24 -18 18 M18 18 Q30 24 42 18', 7), line('M-20 50 Q4 66 26 44')],
  wink: [blush() + line('M-46 -4 Q-30 -10 -14 -6 M14 -12 Q30 -24 46 -14') + line('M-42 18 Q-30 8 -18 18', 7) + eye(30), line('M-22 46 Q4 72 30 42')],
};
const FACES = Object.fromEntries(Object.entries(FACE_PARTS).map(([k, [top, mouth, after = '']]) => [k, top + mouth + after]));

// ---------- talking ----------
// While Stiko speaks, the renderer sets how open his mouth is: 0 closed, 0.5 half, 1 wide.
let TALK = 0;
const setTalk = (v) => { TALK = v; };
const MOOD = { confident: 'smile', laughing: 'smile', proud: 'smile', blink: 'smile', wink: 'smile', sad: 'sad', worried: 'sad' };
function talkingMouth(face, open) {
  const mood = MOOD[face] || 'plain', w = 18 + 8 * open, h = 10 + 16 * open;
  const top = mood === 'sad' ? 54 : 48, bottom = top + h + (mood === 'smile' ? 4 : 0);
  const lip = mood === 'smile' ? top + 6 : mood === 'sad' ? top - 10 : top - 3;
  let s = `<path d="M${-w} ${top} Q0 ${lip} ${w} ${top} Q${w * 0.9} ${bottom} 0 ${bottom} Q${-w * 0.9} ${bottom} ${-w} ${top} Z" fill="${C.INK}" ${S} stroke-width="5" stroke-linejoin="round"/>`;
  if (open > 0.6) s += `<path d="M-11 ${bottom - 5} Q0 ${bottom - 15} 11 ${bottom - 5} Q6 ${bottom - 2} 0 ${bottom - 2} Q-6 ${bottom - 2} -11 ${bottom - 5} Z" fill="#FF7A7A"/>`;
  return s;
}
const faceNow = (face) => {
  if (TALK < 0.2 || !FACE_PARTS[face]) return FACES[face];
  const [top, , after = ''] = FACE_PARTS[face];
  return top + talkingMouth(face, TALK) + after;
};

// ---------- Stiko ----------
const sleeve = (d, color = C.PURPLE, width = 26) =>
  `<path d="${d}" fill="none" ${S} stroke-width="${width + 14}"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff" ${S} stroke-width="7"/>`;

// An arm: quadratic from shoulder s through control c to hand h.
function arm({ s, c, h, kind = 'open', watch = false, width = 26, color = C.PURPLE }) {
  let out = sleeve(`M${s[0]} ${s[1]} Q${c[0]} ${c[1]} ${h[0]} ${h[1]}`, color, width);
  const dx = h[0] - c[0], dy = h[1] - c[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  if (watch) {
    const wx = h[0] - ux * 28, wy = h[1] - uy * 28, px = -uy * 14, py = ux * 14;
    out += line(`M${wx - px} ${wy - py} L${wx + px} ${wy + py}`, 11) + `<circle cx="${wx}" cy="${wy}" r="6" fill="${C.ORANGE}" ${S} stroke-width="3.5"/>`;
  }
  if (kind === 'pocket') return out + line(`M${h[0] - 22} ${h[1] - 4} Q${h[0]} ${h[1] + 12} ${h[0] + 22} ${h[1] - 4}`, 5);
  if (kind === 'point') {
    const fx = h[0] + ux * 30, fy = h[1] + uy * 30;
    out += `<path d="M${h[0]} ${h[1]} L${fx} ${fy}" ${S} stroke-width="17"/><path d="M${h[0]} ${h[1]} L${fx} ${fy}" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`;
  }
  return out + hand(h[0], h[1]);
}

const POSES = {
  wave: { R: { s: [50, 114], c: [100, 112], h: [104, 46], back: true }, L: { s: [-52, 116], c: [-98, 192], h: [-46, 244], kind: 'pocket' } },
  fan: { R: { s: [50, 114], c: [118, 112], h: [124, 4], back: true }, L: { s: [-52, 116], c: [-80, 172], h: [-74, 228] } },
  armsUp: { R: { s: [50, 114], c: [104, 86], h: [118, 8], back: true }, L: { s: [-52, 116], c: [-106, 86], h: [-120, 8], back: true } },
  hold: { R: { s: [50, 114], c: [84, 176], h: [26, 176] }, L: { s: [-52, 116], c: [-86, 176], h: [-28, 176] } },
  holdLow: { R: { s: [50, 114], c: [78, 204], h: [28, 222] }, L: { s: [-52, 116], c: [-80, 204], h: [-30, 222] } },
  point: { R: { s: [50, 114], c: [100, 136], h: [132, 96], kind: 'point' }, L: { s: [-52, 116], c: [-98, 192], h: [-46, 244], kind: 'pocket' } },
  salute: { R: { s: [50, 114], c: [86, 174], h: [74, 226] }, L: { s: [-52, 116], c: [-128, 96], h: [-104, -14] } },
  laugh: { R: { s: [50, 114], c: [92, 186], h: [40, 210] }, L: { s: [-52, 116], c: [-104, 120], h: [-126, 60], back: true } },
  down: { R: { s: [50, 114], c: [78, 172], h: [72, 228] }, L: { s: [-52, 116], c: [-80, 172], h: [-74, 228] } },
};

function legs() {
  const shoe = (m) => g(`scale(${m} 1) translate(-6 0)`,
    `<path d="M-66 362 Q-70 334 -38 336 L-12 338 Q2 344 -2 362 Z" fill="#fff" ${S} stroke-width="7"/>` +
    `<path d="M-67 352 L-1 352 L-2 362 L-66 362 Z" fill="${C.ORANGE}" ${S} stroke-width="6"/>` + line('M-30 340 L-24 348 M-20 339 L-15 347', 4));
  return `<path d="M-56 226 L56 226 L50 342 L12 342 L5 266 L-5 266 L-12 342 L-50 342 Z" fill="${C.NAVY}" ${S} stroke-width="7"/>` +
    line('M-51 326 L-12 326 M12 326 L51 326', 5) +
    `<path d="M-50 328 L-13 328 L-12 341 L-50 341 Z M13 328 L50 328 L50 341 L12 341 Z" fill="${C.NAVY_LIGHT}"/>` + shoe(1) + shoe(-1);
}

function torso() {
  return `<path d="M-58 98 C-64 150 -66 190 -62 236 L62 236 C66 190 64 150 58 98 Z" fill="${C.PURPLE}" ${S} stroke-width="8"/>
  <path d="M-24 100 L24 100 L28 236 L-28 236 Z" fill="#fff" ${S} stroke-width="6"/>
  <circle cx="0" cy="164" r="13" fill="${C.ORANGE}" ${S} stroke-width="4.5"/>
  <path d="M-4 157 L7 164 L-4 171 Z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
  ${line('M-62 220 L-27 220 M27 220 L62 220', 5)}
  <ellipse cx="0" cy="94" rx="62" ry="22" fill="${C.PURPLE_DARK}" ${S} stroke-width="7"/>
  ${line('M-33 106 L-35 144 M33 106 L35 144', 10)}${line('M-33 106 L-35 144 M33 106 L35 144', 4.5, '#fff')}`;
}

// Puffed up from wearing every piece of clothing at once; the hoodie stays on top.
function puffyTorso() {
  const bands = ['#3FB27F', '#FFC93C', '#E8453C', '#5BB8FF'];
  let hem = '';
  bands.forEach((col, i) => { hem += `<path d="M${-104 + i * 6} ${236 + i * 10} Q0 ${262 + i * 10} ${104 - i * 6} ${236 + i * 10} L${100 - i * 6} ${248 + i * 10} Q0 ${274 + i * 10} ${-100 + i * 6} ${248 + i * 10} Z" fill="${col}" ${S} stroke-width="5"/>`; });
  return hem + `<path d="M-60 96 C-130 120 -134 220 -104 246 Q0 270 104 246 C134 220 130 120 60 96 Z" fill="${C.PURPLE}" ${S} stroke-width="8"/>
  <path d="M-22 100 L22 100 L26 252 Q0 258 -26 252 Z" fill="#fff" ${S} stroke-width="6"/>
  <circle cx="0" cy="170" r="13" fill="${C.ORANGE}" ${S} stroke-width="4.5"/><path d="M-4 163 L7 170 L-4 177 Z" fill="#fff"/>
  <ellipse cx="0" cy="102" rx="74" ry="26" fill="#3FB27F" ${S} stroke-width="6"/>
  <ellipse cx="0" cy="94" rx="64" ry="22" fill="${C.PURPLE_DARK}" ${S} stroke-width="7"/>`;
}

function head(face, capRot = 0) {
  return `<circle cx="0" cy="0" r="88" fill="#fff" ${S} stroke-width="8"/>
  <path d="M-85 -36 Q-88 -18 -80 -2 Q-76 -14 -74 -36 Z M85 -36 Q88 -18 80 -2 Q76 -14 74 -36 Z" fill="${C.INK}"/>
  ${faceNow(face)}<g transform="rotate(${capRot} 0 -30)">
  <path d="M-86 -38 C-88 -130 88 -130 86 -38 Q0 -22 -86 -38 Z" fill="${C.ORANGE}" ${S} stroke-width="8"/>
  <path d="M0 -104 L0 -31 M-46 -88 Q-36 -64 -38 -35 M46 -88 Q36 -64 38 -35" fill="none" stroke="${C.ORANGE_DARK}" stroke-width="4" stroke-linecap="round"/>
  <path d="M-12 -31 C-60 -46 -132 -50 -166 -32 C-158 -16 -104 -12 -46 -20 C-30 -22 -18 -26 -12 -31 Z" fill="${C.ORANGE_DARK}" ${S} stroke-width="7"/>
  <circle cx="0" cy="-106" r="7" fill="${C.ORANGE}" ${S} stroke-width="5"/></g>`;
}

// Stiko. opts: face, pose, puffy, hideLegs, held (markup drawn between the body and the front arms).
function stiko({ face = 'confident', pose = 'wave', puffy = false, held = '', hideLegs = false, arms: over = {}, headRot = 0, capRot = 0 } = {}) {
  const P = { ...POSES[pose], ...over };
  const arms = (back) => ['R', 'L'].map((k) => {
    const a = P[k];
    if (!!a.back !== back) return '';
    const o = { ...a, watch: k === 'R' };
    if (puffy) { o.s = [a.s[0] * 1.6, a.s[1] + 10]; o.c = [a.c[0] * 1.35, a.c[1]]; o.width = 40; }
    return arm(o);
  }).join('');
  return (hideLegs ? '' : legs()) + arms(true) + (puffy ? puffyTorso() : torso()) + held + arms(false) + g(`rotate(${headRot} 0 80)`, head(face, capRot));
}

// ---------- extras: classic line stickmen ----------
function extra({ face = 'confident', arms = 'down', tuft = false, phone = false, shiver = false } = {}) {
  const A = {
    down: 'M0 70 L-40 150 M0 70 L40 150',
    up: 'M0 70 L-44 0 M0 70 L44 0',
    phone: 'M0 70 L-30 120 L-6 96 M0 70 L30 120 L6 96',
    hug: 'M0 70 L-36 110 L10 120 M0 70 L36 110 L-10 120',
    cheer: 'M0 70 L-50 20 M0 70 L44 130',
    film: 'M0 70 L-22 -60 M0 70 L22 -60',
  }[arms];
  let s = line(`M0 50 L0 170 ${A} M0 170 L-34 270 M0 170 L34 270`, 12);
  if (arms === 'film') s += `<rect x="-26" y="-150" width="52" height="88" rx="10" fill="${C.INK}"/><rect x="-19" y="-141" width="38" height="64" rx="4" fill="#BFE3FF"/>`;
  if (phone) s += `<rect x="-22" y="30" width="44" height="74" rx="9" fill="${C.INK}"/><rect x="-16" y="38" width="32" height="54" rx="4" fill="#BFE3FF"/>`;
  s += g('translate(0 -10) scale(0.62)', `<circle cx="0" cy="0" r="88" fill="#fff" ${S} stroke-width="10"/>${FACES[face]}`);
  if (tuft) s += line('M-8 -66 Q-4 -92 10 -84 M2 -66 Q10 -88 22 -76', 8);
  if (shiver) s += line('M-70 20 L-62 30 L-72 40 L-64 50 M70 20 L62 30 L72 40 L64 50', 5);
  return s;
}

// Blend two poses for animation: p = 0 gives pose a, p = 1 gives pose b.
const mix2 = (u, v, p) => [u[0] + (v[0] - u[0]) * p, u[1] + (v[1] - u[1]) * p];
const lerpArm = (a, b, p) => ({ ...(p < 0.5 ? a : b), s: mix2(a.s, b.s, p), c: mix2(a.c, b.c, p), h: mix2(a.h, b.h, p) });
const lerpPose = (pa, pb, p) => ({ R: lerpArm(POSES[pa].R, POSES[pb].R, p), L: lerpArm(POSES[pa].L, POSES[pb].L, p) });

module.exports = { C, S, line, g, FACES, setTalk, POSES, lerpPose, stiko, extra, drop, hand, head, legs, arm, sleeve };
