// Drawing kit for the karak video: Stiko in poses, faces and the talking mouth.
// Copied from videos/snow-in-gulf/code/lib.js, with new poses and colors for this story.
// All Stiko coordinates use his own units: origin at the head center, head radius 88.
const C = {
  INK: '#17171C', PURPLE: '#7B4AE2', PURPLE_DARK: '#5B30C2', ORANGE: '#FF6A2B', ORANGE_DARK: '#D9521A',
  NAVY: '#2A2F4F', NAVY_LIGHT: '#454C78', BLUSH: '#FFB8A3', TEAR: '#5BB8FF', SNOW: '#EAF5FF', SNOW_EDGE: '#9CC8EE',
  SUN: '#FFC93C', RED: '#E8453C', SAND: '#E2B66C', SAND_DARK: '#C9974C', GRAY: '#D8D4CC', TEA: '#B9763A',
  KARAK: '#C98A4B', MILK: '#F6E9D6', DUST: '#D9984A', DUST_DARK: '#B8742F', GREEN: '#3FB27F', SKY: '#8FD3F5',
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
  determined: [blush() + line('M-48 -2 Q-30 -14 -12 -6 M12 -6 Q30 -14 48 -2') + eyes({ dy: 3 }), line('M-18 56 L18 56')],
  strain: [blush('#FF9A87') + line('M-48 -16 L-14 -4 M14 -4 L48 -16') + line('M-42 14 L-20 22 L-42 28 M42 14 L20 22 L42 28', 7),
    `<path d="M-26 46 L26 46 L22 64 L-22 64 Z" fill="#fff" ${S} stroke-width="5.5"/>` + line('M-24 55 L24 55 M-9 46 L-9 64 M8 46 L8 64', 3.5), drop(78, -10)],
  lookR: [blush() + line('M-46 -6 Q-30 -12 -14 -7 M14 -10 Q30 -16 46 -10') + eyes({ dx: 9 }), line('M-16 54 Q0 60 16 54')],
  lookL: [blush() + line('M-46 -10 Q-30 -16 -14 -10 M14 -7 Q30 -12 46 -6') + eyes({ dx: -9 }), line('M-16 54 Q0 60 16 54')],
  lookUp: [blush() + line('M-46 -16 Q-30 -24 -14 -16 M14 -16 Q30 -24 46 -16') + eyes({ dy: -8 }), `<ellipse cx="0" cy="58" rx="10" ry="12" fill="${C.INK}"/>`],
  wink: [blush() + line('M-46 -4 Q-30 -10 -14 -6 M14 -12 Q30 -24 46 -14') + line('M-42 18 Q-30 8 -18 18', 7) + eye(30), line('M-22 46 Q4 72 30 42')],
};
const FACES = Object.fromEntries(Object.entries(FACE_PARTS).map(([k, [top, mouth, after = '']]) => [k, top + mouth + after]));

// ---------- talking ----------
// While Stiko speaks, the renderer sets how open his mouth is: 0 closed, 0.5 half, 1 wide.
let TALK = 0;
const setTalk = (v) => { TALK = v; };
const MOOD = { confident: 'smile', laughing: 'smile', proud: 'smile', blink: 'smile', wink: 'smile', sad: 'sad', worried: 'sad' };
// The face with its mouth open by `open` (0 to 1), for anyone who talks. blink closes open eyes.
const BLINKABLE = new Set(['confident', 'lookR', 'lookL', 'determined', 'worried', 'chatter']);
const faceWith = (face, open, blink = false) => {
  const parts = FACE_PARTS[face];
  const shut = !!parts && blink && BLINKABLE.has(face);
  if (!parts || (open < 0.2 && !shut)) return FACES[face];
  const [top, mouth, after = ''] = parts;
  return (shut ? FACE_PARTS.blink[0] : top) + (open < 0.2 ? mouth : talkingMouth(face, open)) + after;
};
function talkingMouth(face, open) {
  const mood = MOOD[face] || 'plain', w = 18 + 8 * open, h = 10 + 16 * open;
  const top = mood === 'sad' ? 54 : 48, bottom = top + h + (mood === 'smile' ? 4 : 0);
  const lip = mood === 'smile' ? top + 6 : mood === 'sad' ? top - 10 : top - 3;
  let s = `<path d="M${-w} ${top} Q0 ${lip} ${w} ${top} Q${w * 0.9} ${bottom} 0 ${bottom} Q${-w * 0.9} ${bottom} ${-w} ${top} Z" fill="${C.INK}" ${S} stroke-width="5" stroke-linejoin="round"/>`;
  if (open > 0.6) s += `<path d="M-11 ${bottom - 5} Q0 ${bottom - 15} 11 ${bottom - 5} Q6 ${bottom - 2} 0 ${bottom - 2} Q-6 ${bottom - 2} -11 ${bottom - 5} Z" fill="#FF7A7A"/>`;
  return s;
}
// Stiko's mouth follows the voice unless he is muted (someone else is talking).
let MUTE = false;
// The video time in seconds, set by the renderer each frame: blinking and breathing follow it.
let NOW = 0;
const setNow = (t) => { NOW = t; };
const getNow = () => NOW;
// Eyes close for about 0.12 s every 3.7 s; off shifts the rhythm so people do not blink together.
const blinking = (off = 0) => ((NOW + off) % 3.7) > 3.58;
const faceNow = (face) => faceWith(face, MUTE ? 0 : TALK, blinking(0));
const getTalk = () => TALK;
// Turning: a face seen from three-quarters moves toward where the person looks and gets narrower.
// k = -1 looks left, 1 looks right, 0 at you.
const faceTurn = (k) => `translate(${(42 * k).toFixed(1)} 0) scale(${(1 - 0.28 * Math.abs(k)).toFixed(3)} 1)`;
const smooth = (p) => p * p * (3 - 2 * p);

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
  // New for the karak story.
  drink: { R: { s: [50, 114], c: [96, 170], h: [40, 70] }, L: { s: [-52, 116], c: [-80, 172], h: [-74, 228] } },
  cupOut: { R: { s: [50, 114], c: [110, 150], h: [150, 92] }, L: { s: [-52, 116], c: [-98, 192], h: [-46, 244], kind: 'pocket' } },
  flex: { R: { s: [50, 114], c: [140, 120], h: [118, 20], back: true }, L: { s: [-52, 116], c: [-142, 120], h: [-120, 20], back: true } },
  liftOne: { R: { s: [50, 114], c: [90, 40], h: [96, -150], back: true }, L: { s: [-52, 116], c: [-80, 172], h: [-74, 228] } },
  liftTwo: { R: { s: [50, 114], c: [100, 30], h: [70, -140], back: true }, L: { s: [-52, 116], c: [-100, 30], h: [-70, -140], back: true } },
  clap: { R: { s: [50, 114], c: [110, 150], h: [14, 136] }, L: { s: [-52, 116], c: [-112, 150], h: [-14, 136] } },
  clapOpen: { R: { s: [50, 114], c: [130, 120], h: [150, 70] }, L: { s: [-52, 116], c: [-132, 120], h: [-150, 70] } },
  shrug: { R: { s: [50, 114], c: [120, 150], h: [150, 80] }, L: { s: [-52, 116], c: [-122, 150], h: [-150, 80] } },
  push: { R: { s: [50, 114], c: [120, 130], h: [190, 120], kind: 'point' }, L: { s: [-52, 116], c: [-80, 172], h: [-74, 228] } },
  pointBack: { R: { s: [50, 114], c: [78, 172], h: [72, 228] }, L: { s: [-52, 116], c: [-110, 130], h: [-150, 96], kind: 'point' } },
  hug: { R: { s: [50, 114], c: [150, 170], h: [190, 150] }, L: { s: [-52, 116], c: [100, 210], h: [170, 200] } },
  run: { R: { s: [50, 114], c: [110, 170], h: [120, 120] }, L: { s: [-52, 116], c: [-110, 190], h: [-120, 150] } },
};

// Stiko's sneaker, left foot (toe to the left), in his own units: ankle at about (-18, 342).
const SHOE = `<path d="M-66 362 Q-70 334 -38 336 L-12 338 Q2 344 -2 362 Z" fill="#fff" ${S} stroke-width="7"/>` +
  `<path d="M-67 352 L-1 352 L-2 362 L-66 362 Z" fill="${C.ORANGE}" ${S} stroke-width="6"/>` + line('M-30 340 L-24 348 M-20 339 L-15 347', 4);

// Legs seen from the front (standing, facing you).
function legs() {
  const shoe = (m) => g(`scale(${m} 1) translate(-6 0)`, SHOE);
  return `<path d="M-56 226 L56 226 L50 342 L12 342 L5 266 L-5 266 L-12 342 L-50 342 Z" fill="${C.NAVY}" ${S} stroke-width="7"/>` +
    line('M-51 326 L-12 326 M12 326 L51 326', 5) +
    `<path d="M-50 328 L-13 328 L-12 341 L-50 341 Z M13 328 L50 328 L50 341 L12 341 Z" fill="${C.NAVY_LIGHT}"/>` + shoe(1) + shoe(-1);
}

// Legs seen from three-quarters, facing left (a = how far he has turned). wk: walking,
// { ph: phase (one step cycle = 1), amp: 0..1 }. Each leg swings from the hip; the shoes point
// where he faces and roll heel to toe.
const HIP_Y = 250, LEG = 92, LEG_SWING = 0.44;
function legsSide(a, wk) {
  const sn = wk ? Math.sin(2 * Math.PI * wk.ph) : 0, A = wk ? LEG_SWING * wk.amp * sn : 0;
  const hx = 22 - 10 * a, sq = 1 - 0.12 * a;
  const leg = (x0, ang, color) => {
    const fx = x0 - LEG * Math.sin(ang), fy = HIP_Y + LEG * Math.cos(ang);
    // The knee bends a little forward on the leg that swings behind.
    const kx = (x0 + fx) / 2 - 16 * Math.max(0, -ang), ky = (HIP_Y + fy) / 2;
    return sleeve(`M${x0} ${HIP_Y} Q${kx} ${ky} ${fx} ${fy}`, color, 32) +
      g(`translate(${fx.toFixed(1)} ${fy.toFixed(1)}) rotate(${(ang * 180 / Math.PI * 0.6).toFixed(1)}) translate(18 -342)`, SHOE);
  };
  return leg(-hx, -A, '#232845') + leg(hx, A, C.NAVY) +
    g(`scale(${sq} 1)`, `<path d="M-56 226 L56 226 L52 268 Q0 276 -52 268 Z" fill="${C.NAVY}"/>` + line('M-52 268 L-56 226 L56 226 L52 268', 7));
}

// The body. a: how far he has turned (facing left); mir: the whole figure will be mirrored to face right.
function torso(a = 0, mir = false) {
  const sq = 1 - 0.12 * a, f = -20 * a, tw = 1 - 0.22 * a;
  const tee = `translate(${f} 0) scale(${tw} 1)`;
  const tri = mir ? 'M4 157 L-7 164 L4 171 Z' : 'M-4 157 L7 164 L-4 171 Z';
  return g(`scale(${sq} 1)`, `<path d="M-58 98 C-64 150 -66 190 -62 236 L62 236 C66 190 64 150 58 98 Z" fill="${C.PURPLE}" ${S} stroke-width="8"/>`) +
  g(tee, `<path d="M-24 100 L24 100 L28 236 L-28 236 Z" fill="#fff" ${S} stroke-width="6"/>`) +
  g(`translate(${f * 1.1} 0)`, `<circle cx="0" cy="164" r="13" fill="${C.ORANGE}" ${S} stroke-width="4.5"/><path d="${tri}" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`) +
  line(`M${-62 * sq} 220 L${f - 27 * tw} 220 M${f + 27 * tw} 220 L${62 * sq} 220`, 5) +
  `<ellipse cx="${f * 0.5}" cy="94" rx="${62 * sq}" ry="22" fill="${C.PURPLE_DARK}" ${S} stroke-width="7"/>` +
  g(tee, line('M-33 106 L-35 144 M33 106 L35 144', 10) + line('M-33 106 L-35 144 M33 106 L35 144', 4.5, '#fff'));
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

// The head. a: how far he has turned (facing left); mir: the figure will be mirrored to face right.
// The cap's side brim swings round to point forward as he turns.
function head(face, capRot = 0, a = 0, mir = false) {
  if (mir) face = { lookR: 'lookL', lookL: 'lookR' }[face] || face;
  const tufts = (a > 0.35 ? '' : 'M-85 -36 Q-88 -18 -80 -2 Q-76 -14 -74 -36 Z ') + 'M85 -36 Q88 -18 80 -2 Q76 -14 74 -36 Z';
  const brim = mir ? -1 + 2 * smooth(a) : 1;
  return `<circle cx="0" cy="0" r="88" fill="#fff" ${S} stroke-width="8"/>
  <path d="${tufts}" fill="${C.INK}"/>
  ${a ? g(faceTurn(-a), faceNow(face)) : faceNow(face)}<g transform="rotate(${capRot} 0 -30)">
  <path d="M-86 -38 C-88 -130 88 -130 86 -38 Q0 -22 -86 -38 Z" fill="${C.ORANGE}" ${S} stroke-width="8"/>
  <g transform="translate(${-18 * a} 0) scale(${1 - 0.2 * a} 1)"><path d="M0 -104 L0 -31 M-46 -88 Q-36 -64 -38 -35 M46 -88 Q36 -64 38 -35" fill="none" stroke="${C.ORANGE_DARK}" stroke-width="4" stroke-linecap="round"/></g>
  <g transform="scale(${brim.toFixed(3)} 1)"><path d="M-12 -31 C-60 -46 -132 -50 -166 -32 C-158 -16 -104 -12 -46 -20 C-30 -22 -18 -26 -12 -31 Z" fill="${C.ORANGE_DARK}" ${S} stroke-width="7"/></g>
  <circle cx="${-10 * a}" cy="-106" r="7" fill="${C.ORANGE}" ${S} stroke-width="5"/></g>`;
}

// Poses seen from three-quarters, facing left: the hands work in front of him (to the left).
// R is the near arm, L the far one (drawn behind the body). Poses without an entry keep their front shape.
const SIDE = {
  down: { R: { s: [35, 114], c: [40, 174], h: [16, 230] }, L: { s: [-35, 116], c: [-28, 174], h: [-10, 226], back: true } },
  drink: { R: { s: [35, 114], c: [24, 196], h: [-62, 76] }, L: { s: [-35, 116], c: [-28, 174], h: [-10, 226], back: true } },
  cupOut: { R: { s: [35, 114], c: [-4, 178], h: [-112, 124] }, L: { s: [-35, 116], c: [-28, 174], h: [-10, 226], back: true } },
  hold: { R: { s: [35, 114], c: [10, 196], h: [-74, 164] }, L: { s: [-35, 116], c: [-60, 186], h: [-92, 150], back: true } },
  phone: { R: { s: [35, 114], c: [24, 204], h: [-66, 160] }, L: { s: [-35, 116], c: [-50, 190], h: [-84, 150], back: true } },
  reach: { R: { s: [35, 114], c: [-20, 190], h: [-126, 206] }, L: { s: [-35, 116], c: [-28, 174], h: [-10, 226], back: true } },
  liftOne: { R: { s: [35, 114], c: [70, 20], h: [24, -156], back: true }, L: { s: [-35, 116], c: [-28, 174], h: [-10, 226], back: true } },
  point: { R: { s: [35, 114], c: [-20, 132], h: [-140, 96], kind: 'point' }, L: { s: [-35, 116], c: [-28, 174], h: [-10, 226], back: true } },
  wave: { R: { s: [35, 114], c: [60, 100], h: [30, 20], back: true }, L: { s: [-35, 116], c: [-28, 174], h: [-10, 226], back: true } },
  shrug: { R: { s: [35, 114], c: [80, 160], h: [100, 90] }, L: { s: [-35, 116], c: [-90, 160], h: [-110, 90], back: true } },
  cheers: { R: { s: [35, 114], c: [-40, 104], h: [-150, 10] }, L: { s: [-35, 116], c: [-28, 174], h: [-10, 226], back: true } },
  holdLow: { R: { s: [35, 114], c: [20, 210], h: [-62, 214] }, L: { s: [-35, 116], c: [-60, 206], h: [-84, 208], back: true } },
  hug: { R: { s: [35, 114], c: [-30, 204], h: [-140, 176] }, L: { s: [-35, 116], c: [-100, 140], h: [-156, 150], back: true } },
  push: { R: { s: [35, 114], c: [-40, 132], h: [-164, 118], kind: 'point' }, L: { s: [-35, 116], c: [-28, 174], h: [-10, 226], back: true } },
  run: { R: { s: [35, 114], c: [70, 176], h: [-14, 150] }, L: { s: [-35, 116], c: [-96, 150], h: [-66, 106], back: true } },
  armsUp: { R: { s: [12, 116], c: [-58, 36], h: [-128, -112] }, L: { s: [-12, 118], c: [-112, 56], h: [-196, -52], back: true } },
  liftTwo: { R: { s: [35, 114], c: [64, 30], h: [10, -150], back: true }, L: { s: [-35, 116], c: [-56, 30], h: [-56, -146], back: true } },
  clapOpen: { R: { s: [35, 114], c: [100, 100], h: [92, 20], back: true }, L: { s: [-35, 116], c: [-112, 100], h: [-164, 40], back: true } },
  clap: { R: { s: [35, 114], c: [10, 170], h: [-122, 110] }, L: { s: [-35, 116], c: [-90, 150], h: [-128, 104], back: true } },
  laugh: { R: { s: [35, 114], c: [10, 200], h: [-40, 206] }, L: { s: [-35, 116], c: [-70, 90], h: [-90, 30], back: true } },
};
// A pose as it looks for a turn (-1..1): the front shape blended into the side shape.
const poseT = (name, turn = 0) => (SIDE[name] && turn ? lerpPoseOf(POSES[name], SIDE[name], smooth(Math.min(1, Math.abs(turn)))) : POSES[name]);
const lerpPoseT = (pa, pb, p, turn = 0) => lerpPoseOf(poseT(pa, turn), poseT(pb, turn), p);
POSES.phone = { R: { s: [50, 114], c: [96, 200], h: [34, 160] }, L: { s: [-52, 116], c: [-98, 200], h: [-30, 164] } };
POSES.reach = { R: { s: [50, 114], c: [110, 190], h: [150, 200] }, L: { s: [-52, 116], c: [-80, 172], h: [-74, 228] } };
POSES.cheers = { R: { s: [50, 114], c: [110, 110], h: [120, 20] }, L: { s: [-52, 116], c: [-80, 172], h: [-74, 228] } };

// Stiko. opts: face, pose, puffy, hideLegs, held (markup drawn between the body and the front arms).
//   turn: -1 faces left, 1 faces right, 0 looks at you (in between: partly turned).
//   walk: the step phase while walking (a number, or { ph, amp } to ease in and out); null when standing.
//   inHand: { R, L }: functions (x, y) -> markup for what that hand holds, drawn with the hand.
//   lean: degrees forward, toward where he faces (running, pushing).
function stiko({ face = 'confident', pose = 'wave', puffy = false, held = '', front = '', hideLegs = false, arms: over = {}, headRot = 0, capRot = 0, mute = false,
  turn = 0, walk = null, inHand = {}, lean = 0 } = {}) {
  MUTE = mute;
  const a = Math.min(1, Math.abs(turn)), mir = turn > 0, sa = smooth(a);
  const wk = walk == null ? null : typeof walk === 'number' ? { ph: walk, amp: 1 } : walk;
  const sn = wk ? Math.sin(2 * Math.PI * wk.ph) : 0;
  const base = SIDE[pose] && a > 0 ? lerpPoseOf(POSES[pose], SIDE[pose], sa) : POSES[pose];
  const P = { ...base, ...over };
  const sq = 1 - 0.3 * a;
  const parts = ['R', 'L'].map((k) => {
    const A = P[k], o = { ...A, watch: k === 'R' };
    if (puffy) { o.s = [A.s[0] * 1.6, A.s[1] + 10]; o.c = [A.c[0] * 1.35, A.c[1]]; o.width = 40; }
    else if (!SIDE[pose]) o.s = [A.s[0] * sq, A.s[1]];
    // Hanging arms swing while he walks, against the legs.
    if (wk && (A.h[1] > 190 || pose === 'run')) {
      const d = (k === 'R' ? 1 : -1) * (pose === 'run' ? 46 : 34) * wk.amp * sn;
      o.h = [A.h[0] + d, A.h[1] - Math.abs(d) * 0.2]; o.c = [A.c[0] + d * 0.5, A.c[1]];
    }
    const back = !!A.back || (a > 0.4 && k === 'L' && !A.front);
    return { back, svg: arm(o) + (inHand[k] ? inHand[k](o.h[0], o.h[1]) : '') };
  });
  const arms = (back) => parts.filter((x) => x.back === back).map((x) => x.svg).join('');
  // Alive: a slow breath when standing, a small nod while talking.
  const bob = wk ? 0 : 1.6 * Math.sin(2 * Math.PI * 0.31 * NOW);
  const nod = MUTE ? 0 : 2.4 * TALK * Math.sin(NOW * 8.5);
  const sideLegs = wk || a >= 0.3;
  let out = (hideLegs ? '' : sideLegs ? legsSide(a, wk) : legs()) + arms(true) + (puffy ? puffyTorso() : torso(a, mir)) + held + arms(false) + front +
    g(`translate(0 ${bob.toFixed(2)}) rotate(${(headRot + nod).toFixed(2)} 0 80)`, head(face, capRot, a, mir));
  // Feet stay on the ground: the body dips when the legs are spread.
  const drop = wk ? LEG * (1 - Math.cos(LEG_SWING * wk.amp * sn)) : 0;
  if (drop) out = g(`translate(0 ${drop.toFixed(2)})`, out);
  // lean: degrees forward (toward where he faces), about his feet.
  if (lean) out = g(`rotate(${-lean} 0 362)`, out);
  if (mir) out = g('scale(-1 1)', out);
  MUTE = false;
  return out;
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
const lerpPoseOf = (A, B, p) => ({ R: lerpArm(A.R, B.R, p), L: lerpArm(A.L, B.L, p) });
const lerpPose = (pa, pb, p) => lerpPoseOf(POSES[pa], POSES[pb], p);

module.exports = { C, S, line, g, FACES, FACE_PARTS, faceWith, setTalk, getTalk, setNow, getNow, blinking, faceTurn, smooth, SIDE, POSES, lerpPose, lerpPoseOf, poseT, lerpPoseT, stiko, extra, drop, hand, head, legs, arm, sleeve, torso };
