// Shared helpers for the 30 scenes: placing Stiko and people, the power badge,
// who is talking, camera shake, and the rooftop shot used in scenes 1, 2 and 25.
const L = require('./lib');
const P = require('./props');
const B = require('./bg');
const K = require('./anim-kit');
const { person, silhouette } = require('./people');
const T = require('./timing');
const { C, g, line } = L;
const { seg, lerp, E, at } = K;

const W = 1920, H = 1080;
K.setFrame(W, H);
B.setSize(W, H, 0.62);

// Main ground line: feet stay above the caption strip at the bottom.
const GROUND = 955;
// Camera that never shows past the frame edges: (cx, cy) is clamped for zoom k >= 1.
const camC = (k, cx, cy, body) => K.cam(k, Math.min(W - W / (2 * k), Math.max(W / (2 * k), cx)), Math.min(H - H / (2 * k), Math.max(H / (2 * k), cy)), body);
// The city far away, drawn at scale k with its street level at baseY (used from rooftops).
function farCity(baseY, mode, k = 0.55, palms = [380, 1500]) {
  B.setSize(W / k, H, 0.62);
  const s = g(`translate(0 ${baseY * (1 - k)}) scale(${k})`, B.towers(baseY - 120, mode) + palms.map((x) => B.palm(x / k, baseY - 40, mode)).join('') + B.houses(baseY, mode));
  B.setSize(W, H, 0.62);
  return s;
}

// Stiko standing with his feet on groundY.
const stk = (x, gy, s, o) => at(x, gy - 362 * s, s, L.stiko(o));
// A person with feet on groundY; flip mirrors them (to face the other way).
// turn: where they look (-1 left .. 1 right, on screen); walk: step phase while walking (they bob and sway);
// add: markup in their own units, drawn with them (something they carry).
const per = (x, gy, s, type, o = {}) => {
  const turn = (o.flip ? -1 : 1) * (o.turn || 0);
  const ph = o.walk == null ? null : typeof o.walk === 'number' ? o.walk : o.walk.ph;
  const amp = o.walk && typeof o.walk === 'object' ? o.walk.amp : 1;
  const w = ph == null ? 0 : Math.sin(2 * Math.PI * ph);
  const lift = ph == null ? 0 : -7 * amp * (1 - Math.abs(w)) * s;
  const body = g(`translate(${x} ${gy - 362 * s + lift}) scale(${o.flip ? -s : s} ${s})`, person(type, { ...o, turn, walk: ph }) + (o.add || ''));
  return ph == null ? body : g(`rotate(${(1.6 * amp * w).toFixed(2)} ${x} ${gy})`, body);
};

// Walking along keyframes [[t, x], ...]: where someone is at time t, their step phase
// (null when standing still) and which way they face (-1 left, 1 right; 0 before any move).
// stride: how far one full step cycle carries them, in pixels (about 156 x their scale).
function walkAlong(t, keys, stride) {
  let x = keys[0][1], dist = 0, ph = null, dir = 0, amp = 1;
  for (let i = 1; i < keys.length; i++) {
    const [t0, x0] = keys[i - 1], [t1, x1] = keys[i];
    if (x1 !== x0 && t > t0) dir = Math.sign(x1 - x0);
    if (t <= t0) break;
    const p = Math.min(1, (t - t0) / (t1 - t0));
    x = x0 + (x1 - x0) * p;
    dist += Math.abs(x1 - x0) * p;
    if (p < 1 && x1 !== x0) { ph = dist / stride; amp = Math.min(1, (t - t0) / 0.18, (t1 - t) / 0.18); }
  }
  return { x, walk: ph == null ? null : { ph, amp }, dir, ph };
}
// 0 before a, rising to 1 over d, back to 0 from b: for a move that is held, then released.
const span = (t, a, b, d = 0.25) => E.inOut(seg(t, a, a + d)) * (1 - E.inOut(seg(t, b, b + d)));
// Turning smoothly from one facing to another between times a and a + d.
const turnTo = (t, a, from, to, d = 0.3) => lerp(from, to, E.inOut(seg(t, a, a + d)));
// A blurred copy of a background, for close-ups (the eye is on the face).
const blurred = (body, sd = 7) => `<defs><filter id="blur${sd}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="${sd}"/></filter></defs><g filter="url(#blur${sd})">${body}</g>`;
// A soft dark edge around the frame, for evening and close-up shots.
const vignette = (k = 0.35) => `<defs><radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${k}"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#vig)"/>`;
// The voice's mouth value for someone who is talking now (0 when they are not).
const talk = (on) => (on ? L.getTalk() : 0);
const inside = (t, a, b) => t >= a && t < b;

// Power after n cups: 2^n, as Arabic digits with thousands separators.
const ar = (n) => n.toLocaleString('en-US').replace(/,/g, '٬').replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const mult = (n) => '×' + ar(2 ** n);
// The badge for n cups, bouncing when it appears at `from`.
const cupBadge = (t, n, from = 0.3, text) => {
  const a = seg(t, from, from + 0.25);
  if (a <= 0) return '';
  return `<g opacity="${a}">` + P.badge(W, ar(n), text || mult(n), seg(t, from, from + 0.5), { hot: n >= 10 }) + '</g>';
};
// Small camera shake between a and a + dur.
const shake = (t, a, dur = 0.4, amp = 14) => {
  const p = seg(t, a, a + dur);
  if (p <= 0 || p >= 1) return '';
  const k = amp * (1 - p);
  return `translate(${k * Math.sin(t * 90)} ${k * Math.cos(t * 77)})`;
};
const shaken = (t, a, dur, amp, body) => { const s = shake(t, a, dur, amp); return s ? g(s, body) : body; };
// A short "pop" scale: 0 before a, overshoots, settles to 1.
const popIn = (t, a, d = 0.35) => (t < a ? 0 : E.back(seg(t, a, a + d)));

// Stiko holding a karak cup in his right hand (pose cupOut or drink).
// The cup follows the right hand wherever the pose (or walking, or turning) puts it.
const cupHand = { cupOut: [150, 92], drink: [40, 70], hold: [28, 176], liftOne: [96, -150], down: [72, 228] };
const cupIn = (t, o = {}) => ({ R: (x, y) => P.karak(x + 6, y + 34, 0.5, { t, ...o }) });
const withCup = (pose, t, o = {}) => ({ pose, front: '', inHand: cupIn(t, o) });

// ---------- the rooftop shot (scenes 1 and 25, and the photo in scene 2) ----------
// o: front/top of the haboob, arms (0 down .. 1 up), inhale (0..1), clap (0 open .. 1 together),
//    armsPose (a full arm pose, overrides arms and clap), aura strength, runners (show people running below), face,
//    extra (drawn just after the sky), over (drawn on top, in world space), turn (where Stiko faces).
const ROOF_Y = 760, FEET = 900, SX = 680;   // Stiko stands at SX; the haboob comes from the right
// Twenty empty cups around him on the roof.
const CUPS20 = Array.from({ length: 20 }, (_, i) => {
  const side = i % 2 ? 1 : -1, k = Math.floor(i / 2);
  return [SX + side * (150 + (k % 5) * 58 + (k >= 5 ? 28 : 0)), FEET - 20 + (k >= 5 ? 44 : 0), (i * 37) % 30 - 15];
});
function rooftop(t, o = {}) {
  const { front = 640, top = 240, arms = 0, inhale = 0, clap = -1, armsPose = null, power = 0, runners = true, face = 'determined', cupsShown = 20, mode = 'dust', haboobOn = true, extra = '', over = '', turn = 0 } = o;
  let s = B.sky(mode) + `<rect y="-700" width="${W}" height="700" fill="${B.SKY[mode][0]}"/>`;
  if (haboobOn) s += g(`translate(${W} 0) scale(-1 1)`, P.haboob(front, top, 760, t));
  s += extra;
  s += farCity(730, mode, 0.42);
  if (runners) {
    for (let i = 0; i < 7; i++) {
      const x = ((i * 300 + t * (120 + i * 20)) % 2300) - 200, types = ['man', 'guy', 'mom', 'man', 'kid', 'guy', 'umFahad'];
      s += per(x, 731 + K.bounce(t, 3, 3, i * 0.3), 0.13, types[i], { face: 'surprised', pose: 'run', red: i === 3 });
    }
  }
  s += B.roof(ROOF_Y, mode === 'dust' ? 'dust' : mode) + P.waterTank(150, 880, 0.7) + P.dish(1760, 870, 0.8);
  CUPS20.slice(0, cupsShown).forEach(([x, y, r]) => { s += P.karak(x, y, 0.32, { steam: false, empty: true, rot: r }); });
  // Stiko: arms rise with `arms`; a clap brings the hands together.
  let pose = L.lerpPoseT('down', 'armsUp', E.inOut(arms), turn);
  if (clap >= 0) pose = L.lerpPoseT('clapOpen', 'clap', clap, turn);
  if (armsPose) pose = armsPose;
  const breathe = 1 + 0.05 * inhale;
  s += P.aura(SX, FEET - 240, power, t);
  s += K.scaleAt(SX, FEET, breathe, 1 + 0.02 * inhale, stk(SX, FEET, 0.95, { pose: 'down', arms: pose, face, turn, capRot: K.wave(t, 2.2, 3) }));
  // Dust blowing across.
  if (haboobOn) for (let i = 0; i < 8; i++) {
    const y = 100 + i * 100, x = W - (((i * 280 + t * 700) % 2400) - 300);
    s += line(`M${x} ${y} Q${x + 60} ${y - 16} ${x + 120} ${y}`, 6, '#F3D9A8');
  }
  return s + over;
}
// The camera for the rooftop: wide at z = 0, close on Stiko at z = 1.
const roofCam = (z, push, body) => camC(1 + 0.28 * z + 0.14 * push, lerp(960, SX + 120, z), lerp(540, 640, z) - 30 * push, body);

module.exports = { span, walkAlong, turnTo, blurred, vignette, cupIn, SX, GROUND, camC, farCity, roofCam, FEET, L, P, B, K, T, C, g, line, W, H, person, silhouette, stk, per, talk, inside, ar, mult, cupBadge, shake, shaken, popIn, withCup, cupHand, rooftop, ROOF_Y };
