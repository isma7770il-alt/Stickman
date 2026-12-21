// The people of the karak story, drawn in Stiko's proportions: head radius 88 at the
// origin, feet at about 362. Each can talk: pass `talk` (0 to 1) to open the mouth.
//   person(type, { face, pose, talk, hold, flip })
const { C, S, line, g, faceWith, arm, sleeve, blinking, faceTurn } = require('./lib');
const DARK = '#22222A';
const SKIN = '#fff';

// ---------- arms ----------
// Hands are in the same place for everyone, so props can be held: chest (±28, 170),
// raised high (±100, -140), forward (150, 110).
const A = (s, c, h, kind) => ({ s, c, h, kind });
const R0 = [50, 114], L0 = [-52, 116];
const ARMS = {
  down: [A(R0, [78, 190], [70, 246]), A(L0, [-80, 190], [-72, 246])],
  wave: [A(R0, [120, 110], [110, 20]), A(L0, [-80, 190], [-72, 246])],
  cheer: [A(R0, [150, 92], [126, -36]), A(L0, [-150, 92], [-126, -36])],
  hold: [A(R0, [84, 186], [28, 176]), A(L0, [-86, 186], [-28, 176])],
  offer: [A(R0, [120, 160], [176, 130]), A(L0, [-80, 190], [-72, 246])],
  offerTwo: [A(R0, [110, 170], [150, 150]), A(L0, [-40, 200], [90, 160])],
  point: [A(R0, [110, 140], [150, 96], 'point'), A(L0, [-80, 190], [-72, 246])],
  shrug: [A(R0, [120, 160], [150, 84]), A(L0, [-122, 160], [-150, 84])],
  scratch: [A(R0, [140, 40], [70, -70]), A(L0, [-80, 190], [-72, 246])],
  hips: [A(R0, [110, 150], [62, 210]), A(L0, [-112, 150], [-64, 210])],
  run: [A(R0, [110, 170], [130, 110]), A(L0, [-110, 190], [-130, 150])],
  lift: [A(R0, [90, 40], [96, -150]), A(L0, [-80, 190], [-72, 246])],
  phone: [A(R0, [90, 200], [30, 150]), A(L0, [-90, 200], [-24, 160])],
  film: [A(R0, [150, 92], [126, -36]), A(L0, [-80, 190], [-72, 246])],
  scream: [A(R0, [150, 60], [140, -60]), A(L0, [-150, 60], [-140, -60])],
  beckon: [A(R0, [140, 120], [170, 60]), A(L0, [-80, 190], [-72, 246])],
  pour: [A(R0, [120, 120], [150, 40]), A(L0, [-90, 190], [-30, 200])],
  clap: [A(R0, [100, 150], [12, 120]), A(L0, [-100, 150], [-12, 120])],
};
const phoneUp = (x, y) => `<rect x="${x - 24}" y="${y - 44}" width="48" height="80" rx="9" fill="${C.INK}"/><rect x="${x - 18}" y="${y - 37}" width="36" height="60" rx="4" fill="#BFE3FF"/>`;
// Draw the arm pair; `back` arms go behind the body. Arm entries can be overridden.
function arms(pose, color, width = 26, over = {}) {
  const [r, l] = ARMS[pose] || ARMS.down;
  const RR = { ...r, ...(over.R || {}) }, LL = { ...l, ...(over.L || {}) };
  let s = arm({ ...RR, color, width }) + arm({ ...LL, color, width });
  if (pose === 'film') s += phoneUp(128, -86);
  if (pose === 'phone') s += `<rect x="-26" y="112" width="52" height="84" rx="10" fill="${C.INK}"/><rect x="-19" y="120" width="38" height="64" rx="4" fill="#BFE3FF"/>`;
  return s;
}

// ---------- facing, walking, blinking ----------
// Set by person() for the one being drawn: FT where the face looks (-1 left .. 1 right),
// WK the step phase while walking (null when standing), BL a blink offset of their own.
let FT = 0, WK = null, BL = 0;
const fx = (body) => (FT ? g(faceTurn(FT), body) : body);
const fw = (f, talk) => faceWith(f, talk, blinking(BL));
const stepSwing = (k = 1) => (WK == null ? 0 : k * Math.sin(2 * Math.PI * WK));

// ---------- heads and clothes ----------
const head = (f, talk, r = 88) => `<circle r="${r}" fill="${SKIN}" ${S} stroke-width="8"/>` + fx(r === 88 ? fw(f, talk) : g(`scale(${r / 88})`, fw(f, talk)));
const beard = (col, short = false) => short
  ? `<path d="M-70 22 Q-60 92 0 96 Q60 92 70 22 Q50 70 24 72 Q0 60 -24 72 Q-50 70 -70 22 Z" fill="${col}" ${S} stroke-width="4"/>`
  : `<path d="M-74 14 Q-66 96 0 100 Q66 96 74 14 Q56 78 0 80 Q-56 78 -74 14 Z" fill="${col}" ${S} stroke-width="4"/>`;
const mustache = (col) => `<path d="M-36 40 Q-18 26 0 36 Q18 26 36 40 Q22 50 0 44 Q-22 50 -36 40 Z" fill="${col}" ${S} stroke-width="4"/>`;
const agal = `<ellipse cy="-98" rx="76" ry="14" fill="none" stroke="${C.INK}" stroke-width="10"/><ellipse cy="-84" rx="78" ry="14" fill="none" stroke="${C.INK}" stroke-width="10"/>`;
const headCloth = (fill) => `<path d="M-94 -26 C-98 -142 98 -142 94 -26 L122 112 L84 104 L70 -16 Q0 -44 -70 -16 L-84 104 L-122 112 Z" fill="${fill}" ${S} stroke-width="7"/>`;
const sandals = (col = '#8A5A33') => {
  const d = stepSwing(16), up = (k) => Math.max(0, k * stepSwing(8));
  return `<ellipse cx="${-30 - d}" cy="${354 - up(1)}" rx="30" ry="12" fill="${col}" ${S} stroke-width="6"/><ellipse cx="${30 + d}" cy="${354 - up(-1)}" rx="30" ry="12" fill="${col}" ${S} stroke-width="6"/>`;
};
const thobe = (fill = '#fff', wide = 0) => `<path d="M${-58 - wide} 96 C${-70 - wide} 170 ${-76 - wide} 270 ${-74 - wide} 344 L${74 + wide} 344 C${76 + wide} 270 ${70 + wide} 170 ${58 + wide} 96 Z" fill="${fill}" ${S} stroke-width="8"/>` +
  line('M0 104 L0 176', 4) + `<circle cy="124" r="4" fill="${C.INK}"/><circle cy="150" r="4" fill="${C.INK}"/>` + sandals();
const legsShorts = (pants, shoe = C.ORANGE) => {
  const d = stepSwing(20), up = (k) => Math.max(0, k * stepSwing(10));
  return sleeve(`M-32 290 L${-34 - d} ${342 - up(1)}`, SKIN, 18) + sleeve(`M32 290 L${34 + d} ${342 - up(-1)}`, SKIN, 18) +
  `<ellipse cx="${-38 - d}" cy="${356 - up(1)}" rx="30" ry="11" fill="${shoe}" ${S} stroke-width="6"/><ellipse cx="${38 + d}" cy="${356 - up(-1)}" rx="30" ry="11" fill="${shoe}" ${S} stroke-width="6"/>` +
  `<path d="M-60 222 L60 222 L58 296 L8 296 L0 262 L-8 296 L-58 296 Z" fill="${pants}" ${S} stroke-width="7"/>`;
};
const shirt = (col) => `<path d="M-58 98 C-62 150 -64 190 -62 236 L62 236 C64 190 62 150 58 98 Z" fill="${col}" ${S} stroke-width="8"/>`;
const sleeves = (col) => `<circle cx="-56" cy="120" r="22" fill="${col}" ${S} stroke-width="6"/><circle cx="56" cy="120" r="22" fill="${col}" ${S} stroke-width="6"/>`;
const hair = `<path d="M-86 -30 C-90 -124 90 -124 86 -30 Q60 -62 24 -50 Q-16 -66 -58 -50 Q-80 -44 -86 -30 Z" fill="${C.INK}"/>`;

const PEOPLE = {
  // Abu Salim, the cafeteria owner: big and calm, white kufi cap, gray beard, karak-brown apron.
  // The strongest man in the story, which nobody knows until the end.
  abuSalim: ({ face, pose, talk, over }) => thobe('#fff', 16) +
    `<path d="M-50 150 L50 150 L62 330 L-62 330 Z" fill="${C.KARAK}" ${S} stroke-width="7"/>` +
    `<rect x="-62" y="300" width="124" height="16" fill="${C.ORANGE}"/>` + line('M-50 150 L-40 104 M50 150 L40 104', 6) +
    `<rect x="-28" y="196" width="56" height="44" rx="6" fill="#B47740" ${S} stroke-width="5"/>` +
    arms(pose, '#fff', 30, over) + head(face, talk) + fx(beard('#C9C5BC', true) + mustache('#9E9A94') +
    line('M-50 -16 Q-30 -30 -12 -18 M12 -18 Q30 -30 50 -16', 11)) +
    `<path d="M-80 -42 C-80 -116 80 -116 80 -42 Q0 -56 -80 -42 Z" fill="#fff" ${S} stroke-width="7"/>` +
    line('M-60 -70 L60 -70 M-66 -54 L66 -54', 3, '#C9C5BC'),

  // Mom: abaya and shayla with a purple trim.
  mom: ({ face, pose, talk, over, trim = C.PURPLE }) =>
    `<path d="M-60 96 C-74 170 -84 280 -86 352 L86 352 C84 280 74 170 60 96 Z" fill="${DARK}" ${S} stroke-width="8"/>` +
    line('M-80 330 L80 330', 6, trim) +
    `<path d="M-104 -10 C-110 -150 110 -150 104 -10 L114 128 Q0 150 -114 128 Z" fill="${DARK}" ${S} stroke-width="7"/>` +
    arms(pose, DARK, 26, over) + `<circle r="80" fill="#fff" ${S} stroke-width="7"/>` + fx(g('scale(0.9)', fw(face, talk))) +
    `<path d="M-82 -16 C-88 -120 88 -120 82 -16 Q0 -52 -82 -16 Z" fill="${DARK}" ${S} stroke-width="6"/>` + line('M-80 -20 Q0 -54 80 -20', 5, trim),

  // Grandma: green jalabiya, white shayla, round glasses.
  grandma: ({ face, pose, talk, over }) =>
    `<path d="M-62 96 C-76 170 -86 280 -88 352 L88 352 C86 280 76 170 62 96 Z" fill="#3E9C6E" ${S} stroke-width="8"/>` +
    [[-30, 180], [24, 230], [-20, 290], [40, 310], [10, 150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${C.SUN}" ${S} stroke-width="3"/>`).join('') +
    `<path d="M-104 -10 C-110 -150 110 -150 104 -10 L114 128 Q0 150 -114 128 Z" fill="#F7F4EE" ${S} stroke-width="7"/>` +
    arms(pose, '#3E9C6E', 26, over) + `<circle r="80" fill="#fff" ${S} stroke-width="7"/>` + fx(g('scale(0.9)', fw(face, talk)) +
    `<circle cx="-27" cy="14" r="22" fill="none" ${S} stroke-width="5"/><circle cx="27" cy="14" r="22" fill="none" ${S} stroke-width="5"/>` + line('M-5 12 L5 12', 5) +
    line('M-60 50 Q-52 58 -44 50 M60 50 Q52 58 44 50', 3)) +
    `<path d="M-82 -16 C-88 -120 88 -120 82 -16 Q0 -52 -82 -16 Z" fill="#F7F4EE" ${S} stroke-width="6"/>`,

  // Your friend: thobe, red shemagh and agal, small mustache.
  friend: ({ face, pose, talk, over }) => thobe() + arms(pose, '#fff', 26, over) + head(face, talk) + fx(mustache(C.INK)) + headCloth('url(#shmagh)') + agal,

  // Abu Fahad, the neighbor: thobe, white ghutra, black beard.
  abuFahad: ({ face, pose, talk, over }) => thobe('#fff', 10) + arms(pose, '#fff', 28, over) + head(face, talk) + fx(beard(C.INK)) + headCloth('#fff') + agal,

  // Um Fahad: abaya with a teal trim.
  umFahad: (o) => PEOPLE.mom({ ...o, trim: '#2EC4B6' }),

  // Your little brother (drawn smaller by the caller): red t-shirt, blue shorts.
  kid: ({ face, pose, talk, over }) => legsShorts('#3FA7F5') + shirt(C.RED) + arms(pose, SKIN, 22, over) + sleeves(C.RED) + head(face, talk) + hair,

  // Young man in a t-shirt and shorts (colors vary).
  guy: ({ face, pose, talk, over, top = '#2EC4B6', pants = C.SUN }) => legsShorts(pants) + shirt(top) + arms(pose, SKIN, 22, over) + sleeves(top) + head(face, talk) + hair,

  // The gym coach: red tracksuit, whistle, short hair, mustache.
  coach: ({ face, pose, talk, over }) =>
    `<path d="M-58 220 L58 220 L54 342 L12 342 L4 262 L-4 262 L-12 342 L-54 342 Z" fill="${C.RED}" ${S} stroke-width="7"/>` + line('M-50 230 L-46 336 M50 230 L46 336', 5, '#fff') +
    `<ellipse cx="-34" cy="354" rx="32" ry="12" fill="#fff" ${S} stroke-width="6"/><ellipse cx="34" cy="354" rx="32" ry="12" fill="#fff" ${S} stroke-width="6"/>` +
    `<path d="M-60 98 C-64 150 -66 190 -62 236 L62 236 C66 190 64 150 60 98 Z" fill="${C.RED}" ${S} stroke-width="8"/>` + line('M0 100 L0 236', 5, '#fff') +
    arms(pose, C.RED, 28, over) + line('M-20 96 L0 150 L20 96', 4) + `<rect x="-14" y="150" width="28" height="16" rx="6" fill="${C.SUN}" ${S} stroke-width="4"/>` +
    head(face, talk) + fx(mustache(C.INK)) + `<path d="M-84 -30 C-88 -120 88 -120 84 -30 Q0 -66 -84 -30 Z" fill="${C.INK}"/>`,

  // Scientist: white lab coat, goggles on the forehead, a tuft of hair.
  scientist: ({ face, pose, talk, over }) =>
    `<path d="M-60 96 C-70 170 -76 270 -74 340 L74 340 C76 270 70 170 60 96 Z" fill="#F4F7FA" ${S} stroke-width="8"/>` +
    line('M0 100 L0 340 M-30 104 L0 170 L30 104', 5) + `<rect x="24" y="190" width="26" height="30" rx="4" fill="none" ${S} stroke-width="4"/>` + line('M30 186 L30 200', 5, '#3FA7F5') + sandals('#555') +
    arms(pose, '#F4F7FA', 26, over) + head(face, talk) +
    line('M-12 -88 Q-6 -118 10 -110 M2 -88 Q12 -116 26 -100', 8) +
    fx(`<rect x="-64" y="-66" width="128" height="34" rx="16" fill="#9FD8FF" ${S} stroke-width="6"/>`) + line('M-88 -50 L-64 -50 M64 -50 L88 -50', 7),

  // Townsman in a thobe and ghutra (white or red), for crowds and the queue.
  man: ({ face, pose, talk, over, red = false }) => thobe() + arms(pose, '#fff', 26, over) + head(face, talk) + fx(beard(C.INK, true)) + headCloth(red ? 'url(#shmagh)' : '#fff') + agal,
};

// Silhouette of a person, all ink: used for the mystery man in scene 2.
// Dark body with its outlines faintly visible, and two white eyes looking at you.
// A man standing in deep shadow: the colors are darkened, the outlines stay, two eyes glint.
const silhouette = (type, o = {}) => `<defs><filter id="shade"><feColorMatrix type="matrix" values="0.17 0 0 0 0.03  0 0.16 0 0 0.02  0 0 0.19 0 0.05  0 0 0 1 0"/></filter></defs>` +
  `<g filter="url(#shade)">${person(type, { ...o, face: 'deadpan' })}</g>` +
  `<ellipse cx="-30" cy="18" rx="8" ry="12" fill="#fff"/><ellipse cx="30" cy="18" rx="8" ry="12" fill="#fff"/>`;

// turn: where the face looks (-1 left .. 1 right); walk: step phase while walking.
const BLINK_OFF = { abuSalim: 1.1, mom: 2.3, grandma: 0.6, friend: 2.9, abuFahad: 1.7, umFahad: 3.3, kid: 0.3, guy: 2.0, coach: 1.4, scientist: 2.6, man: 0.9 };
function person(type, { face = 'confident', pose = 'down', talk = 0, over = {}, turn = 0, walk = null, ...rest } = {}) {
  FT = turn; WK = walk; BL = BLINK_OFF[type] || 0;
  const out = PEOPLE[type]({ face, pose, talk, over, ...rest });
  FT = 0; WK = null; BL = 0;
  return out;
}
module.exports = { person, silhouette, PEOPLE, ARMS };
