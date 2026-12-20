// Clothed townspeople in Stiko's proportions (head radius 88 at the origin, feet at about 362).
// Everyone wears summer clothes, because nobody owns winter clothes.
const { C, S, line, g, FACES, arm, sleeve } = require('./lib');
const DARK = '#22222A';

// Arms hugging the chest against the cold.
const hugArms = (color, width = 26) =>
  arm({ s: [50, 114], c: [86, 196], h: [-26, 168], color, width }) + arm({ s: [-52, 116], c: [-88, 196], h: [28, 152], color, width });

// Other arm poses: one arm up filming with a phone, or both arms up cheering.
const phoneUp = (x, y) => `<rect x="${x - 24}" y="${y - 44}" width="48" height="80" rx="9" fill="${C.INK}"/><rect x="${x - 18}" y="${y - 37}" width="36" height="60" rx="4" fill="#BFE3FF"/>`;
const raised = (side, color, width) => arm({ s: [52 * side, 112], c: [150 * side, 92], h: [126 * side, -36], color, width });
const ARMS = {
  hug: hugArms,
  film: (color, width = 26) => arm({ s: [-52, 116], c: [-88, 196], h: [28, 152], color, width }) + raised(1, color, width) + phoneUp(128, -86),
  cheer: (color, width = 26) => raised(-1, color, width) + raised(1, color, width),
};

const face = (f) => `<circle r="88" fill="#fff" ${S} stroke-width="8"/>${FACES[f]}`;
const beard = (col) => `<path d="M-74 14 Q-66 96 0 100 Q66 96 74 14 Q56 78 0 80 Q-56 78 -74 14 Z" fill="${col}" ${S} stroke-width="4"/>`;
const agal = `<ellipse cy="-98" rx="76" ry="14" fill="none" stroke="${C.INK}" stroke-width="10"/><ellipse cy="-84" rx="78" ry="14" fill="none" stroke="${C.INK}" stroke-width="10"/>`;
const headCloth = (fill) => `<path d="M-94 -26 C-98 -142 98 -142 94 -26 L122 112 L84 104 L70 -16 Q0 -44 -70 -16 L-84 104 L-122 112 Z" fill="${fill}" ${S} stroke-width="7"/>`;

const thobe = () => `<path d="M-58 96 C-68 170 -74 270 -72 344 L72 344 C74 270 68 170 58 96 Z" fill="#fff" ${S} stroke-width="8"/>` +
  line('M0 104 L0 176', 4) + `<circle cy="124" r="4" fill="${C.INK}"/><circle cy="150" r="4" fill="${C.INK}"/>` +
  `<ellipse cx="-30" cy="354" rx="30" ry="12" fill="#8A5A33" ${S} stroke-width="6"/><ellipse cx="30" cy="354" rx="30" ry="12" fill="#8A5A33" ${S} stroke-width="6"/>`;

const PEOPLE = {
  // Man in a thobe with a red shemagh and agal.
  shemagh: (f, pose = 'hug') => thobe() + ARMS[pose]('#fff') + g('', face(f) + beard(C.INK)) + headCloth('url(#shmagh)') + agal,

  // Older man in a thobe and white ghutra, a blanket over his shoulders.
  ghutra: (f, pose = 'hug') => thobe() +
    `<path d="M-60 96 Q-120 200 -104 320 L-56 320 Q-50 200 -24 104 Z M60 96 Q120 200 104 320 L56 320 Q50 200 24 104 Z" fill="#7FA6D8" ${S} stroke-width="6"/>` +
    line('M-92 180 L-46 180 M-98 250 L-52 250 M92 180 L46 180 M98 250 L52 250', 4, '#4E78B0') +
    ARMS[pose]('#7FA6D8') + face(f) + beard('#B9B6B0') + headCloth('#fff') + agal,

  // Woman in an abaya and shayla.
  abaya: (f, pose = 'hug') => `<path d="M-60 96 C-74 170 -84 280 -86 352 L86 352 C84 280 74 170 60 96 Z" fill="${DARK}" ${S} stroke-width="8"/>` +
    `<path d="M-104 -10 C-110 -150 110 -150 104 -10 L114 128 Q0 150 -114 128 Z" fill="${DARK}" ${S} stroke-width="7"/>` +
    ARMS[pose](DARK) + `<circle r="80" fill="#fff" ${S} stroke-width="7"/>` + g('scale(0.9)', FACES[f]) +
    `<path d="M-82 -16 C-88 -120 88 -120 82 -16 Q0 -52 -82 -16 Z" fill="${DARK}" ${S} stroke-width="6"/>`,

  // Young man in a t-shirt, shorts and flip-flops.
  shorts: (f, pose = 'hug', shirt = '#2EC4B6', pants = C.SUN) =>
    sleeve('M-32 290 L-34 342', '#fff', 18) + sleeve('M32 290 L34 342', '#fff', 18) +
    `<ellipse cx="-38" cy="356" rx="30" ry="11" fill="${C.ORANGE}" ${S} stroke-width="6"/><ellipse cx="38" cy="356" rx="30" ry="11" fill="${C.ORANGE}" ${S} stroke-width="6"/>` +
    `<path d="M-60 222 L60 222 L58 296 L8 296 L0 262 L-8 296 L-58 296 Z" fill="${pants}" ${S} stroke-width="7"/>` +
    `<path d="M-58 98 C-62 150 -64 190 -62 236 L62 236 C64 190 62 150 58 98 Z" fill="${shirt}" ${S} stroke-width="8"/>` +
    ARMS[pose]('#fff', 22) + `<circle cx="-56" cy="120" r="22" fill="${shirt}" ${S} stroke-width="6"/><circle cx="56" cy="120" r="22" fill="${shirt}" ${S} stroke-width="6"/>` +
    face(f) + `<path d="M-86 -30 C-90 -124 90 -124 86 -30 Q60 -62 24 -50 Q-16 -66 -58 -50 Q-80 -44 -86 -30 Z" fill="${C.INK}"/>`,
};

// A child: the same outfit in other colors, drawn smaller by the caller.
PEOPLE.kid = (f, pose = 'hug') => PEOPLE.shorts(f, pose, C.RED, '#3FA7F5');

const person = (type, f = 'chatter', pose = 'hug') => PEOPLE[type](f, pose);
module.exports = { person, PEOPLE };
