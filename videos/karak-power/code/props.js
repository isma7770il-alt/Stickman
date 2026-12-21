// Props for the karak story. Each returns SVG markup; the origin of each prop is noted.
const { C, S, line, g } = require('./lib');
const tr = (x, y, s, rot, body) => g(`translate(${x} ${y}) rotate(${rot || 0}) scale(${s})`, body);
const txt = (x, y, size, fill, s, extra = '') =>
  `<text x="${x}" y="${y}" font-family="Cairo" font-weight="900" font-size="${size}" fill="${fill}" stroke="${C.INK}" stroke-width="${size * 0.14}" paint-order="stroke" stroke-linejoin="round" text-anchor="middle" direction="rtl" ${extra}>${s}</text>`;
// Left-to-right text, for numbers like ×١٠٢٤ (the × stays on the left).
const txtL = (x, y, size, fill, s) => txt(x, y, size, fill, s).replace('direction="rtl"', 'direction="ltr" unicode-bidi="bidi-override"');
const SHMAGH = `<defs><pattern id="shmagh" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#fff"/><path d="M0 0 L18 18 M18 0 L0 18" stroke="${C.RED}" stroke-width="3.5"/></pattern></defs>`;

// ---------- karak ----------
// Paper cup of karak, origin at the bottom center. Steam curls drift with t.
const karak = (x, y, s = 1, { t = 0, steam = true, empty = false, rot = 0 } = {}) => tr(x, y, s, rot,
  `<path d="M-44 -120 L44 -120 L34 0 L-34 0 Z" fill="#fff" ${S} stroke-width="7"/>
   <path d="M-41 -84 L41 -84 L38 -50 L-38 -50 Z" fill="${C.ORANGE}"/>${line('M-41 -84 L41 -84 M-38 -50 L38 -50', 5)}
   <ellipse cx="0" cy="-120" rx="48" ry="12" fill="${empty ? '#E9E2D6' : C.KARAK}" ${S} stroke-width="6"/>` +
  (steam && !empty ? line(`M-16 -146 Q${-28 + 6 * Math.sin(t * 4)} -166 -16 -186 M12 -146 Q${0 - 6 * Math.sin(t * 4 + 1)} -170 12 -194`, 6, '#BDB7AC') : ''));

// Steel pot of karak with a long handle, origin at the bottom center.
const pot = (x, y, s = 1, { rot = 0, empty = false, t = 0 } = {}) => tr(x, y, s, rot,
  line('M90 -110 L210 -150', 16) + line('M90 -110 L210 -150', 7, '#9AA3AD') +
  `<path d="M-100 -150 L100 -150 L88 0 L-88 0 Z" fill="#C9D1D9" ${S} stroke-width="8"/>` + line('M-94 -110 L94 -110', 5, '#9AA3AD') +
  `<ellipse cx="0" cy="-150" rx="104" ry="22" fill="${empty ? '#7D858E' : C.KARAK}" ${S} stroke-width="7"/>` +
  (empty ? '' : line(`M-30 -184 Q${-44 + 8 * Math.sin(t * 3)} -214 -30 -244 M30 -184 Q${16 - 8 * Math.sin(t * 3)} -220 30 -256`, 7, '#BDB7AC')));

// Abu Salim's cafeteria: shop front with a striped awning, serving window and a sign.
// Origin at the bottom center; about 640 wide and 560 tall. lit: night lights on.
function cafeteria(x, y, s = 1, { lit = false, sign = true, inside = '' } = {}) {
  let stripes = '';
  for (let i = 0; i < 8; i++) stripes += `<path d="M${-320 + i * 80} -400 L${-240 + i * 80} -400 L${-240 + i * 80} -340 Q${-280 + i * 80} -308 ${-320 + i * 80} -340 Z" fill="${i % 2 ? '#fff' : C.ORANGE}" ${S} stroke-width="6"/>`;
  const glass = lit ? '#FFE08A' : '#5B3A22';
  return tr(x, y, s, 0,
    `<rect x="-300" y="-560" width="600" height="560" fill="#F4EBDD" ${S} stroke-width="8"/>` +
    `<rect x="-300" y="-560" width="600" height="150" fill="${C.KARAK}" ${S} stroke-width="8"/>` +
    (sign ? txt(0, -456, 56, '#fff', 'كافتيريا أبو سالم') : '') +
    karak(-244, -432, 0.42, { steam: false }) + karak(244, -432, 0.42, { steam: false }) +
    `<rect x="-250" y="-330" width="500" height="170" rx="10" fill="${glass}" ${S} stroke-width="7"/>` +
    inside + line('M-80 -330 L-80 -160 M90 -330 L90 -160', 6) +
    `<rect x="-280" y="-170" width="560" height="44" rx="8" fill="${C.ORANGE_DARK}" ${S} stroke-width="7"/>` + stripes +
    `<rect x="-240" y="-126" width="480" height="126" fill="#E8D7BD" ${S} stroke-width="6"/>` +
    [[-160, -60], [0, -60], [160, -60]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="34" fill="#fff" ${S} stroke-width="6"/>` + karak(cx, cy + 22, 0.32, { steam: false })).join('') +
    (lit ? `<circle cx="-200" cy="-300" r="10" fill="#FFF6C9"/><circle cx="0" cy="-300" r="10" fill="#FFF6C9"/><circle cx="200" cy="-300" r="10" fill="#FFF6C9"/>` : ''));
}

// White plastic chair, side view facing right, origin at the bottom center.
const chair = (x, y, s = 1, color = '#fff', rot = 0) => tr(x, y, s, rot,
  `<path d="M-60 -250 Q-70 -170 -56 -120 L60 -120 L66 -132 L-40 -132 Q-50 -190 -40 -246 Z" fill="${color}" ${S} stroke-width="6"/>` +
  line('M-54 -120 L-70 0 M56 -120 L72 0 M-40 -120 L-20 0 M44 -120 L30 0', 10) + line('M-54 -120 L-70 0 M56 -120 L72 0 M-40 -120 L-20 0 M44 -120 L30 0', 4, color));

// Gas cylinder, origin at the bottom center (about 230 tall).
const gasCylinder = (x, y, s = 1, rot = 0) => tr(x, y, s, rot,
  `<rect x="-62" y="-200" width="124" height="200" rx="44" fill="${C.RED}" ${S} stroke-width="8"/>` + line('M-62 -130 L62 -130', 5) +
  `<rect x="-26" y="-232" width="52" height="34" rx="6" fill="#C9D1D9" ${S} stroke-width="6"/>` + line('M-18 -246 L18 -246', 10));

// Big steel milk tank, origin at the bottom center (about 300 tall).
const milkTank = (x, y, s = 1, rot = 0) => tr(x, y, s, rot,
  `<path d="M-80 -250 L80 -250 L96 -200 L96 0 L-96 0 L-96 -200 Z" fill="#DCE3EA" ${S} stroke-width="8"/>` +
  `<rect x="-46" y="-300" width="92" height="54" rx="10" fill="#C9D1D9" ${S} stroke-width="7"/>` +
  line('M-96 -150 L96 -150 M-96 -60 L96 -60', 6, '#9AA3AD') +
  `<circle cx="0" cy="-104" r="30" fill="#fff" ${S} stroke-width="5"/>` + `<path d="M-12 -112 L12 -112 L10 -86 L-10 -86 Z" fill="#5BB8FF"/>`);

// ---------- car ----------
// Side-view car facing right, origin at the bottom center between the wheels.
// door: 'on' | 'off'. person: markup drawn in the driver window (head at about 80, -150).
const DOOR = 'M38 -30 L38 -168 L94 -168 L128 -116 L134 -30 Z';
const doorPiece = (color = '#3FA7F5') => `<path d="${DOOR}" fill="${color}" ${S} stroke-width="7"/>` +
  `<path d="M48 -120 L48 -158 L90 -158 L118 -120 Z" fill="#BFE3FF" ${S} stroke-width="5"/>` + line('M92 -98 L116 -98', 7);
const car = (x, y, s = 1, { color = '#3FA7F5', rot = 0, door = 'on', driver = '', flip = false } = {}) => g(`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`,
  `<path d="M-190 -40 Q-196 -100 -150 -106 L-100 -110 L-60 -170 Q-50 -182 -30 -182 L80 -182 Q100 -182 112 -168 L150 -112 L176 -108 Q200 -102 200 -70 L200 -40 Q200 -20 180 -20 L-170 -20 Q-190 -20 -190 -40 Z" fill="${color}" ${S} stroke-width="8"/>
   <path d="M-44 -116 L-18 -164 L30 -164 L30 -116 Z" fill="#BFE3FF" ${S} stroke-width="6"/>` +
  (door === 'off' ? `<path d="${DOOR}" fill="#3A3A46" ${S} stroke-width="7"/><path d="M60 -40 L60 -110 Q64 -126 84 -126 L84 -40 Z" fill="#7A5232" ${S} stroke-width="5"/>` + driver
    : driver + doorPiece(color)) +
  `<circle cx="-110" cy="-20" r="40" fill="${C.INK}"/><circle cx="-110" cy="-20" r="16" fill="#C9C5BC"/>
   <circle cx="120" cy="-20" r="40" fill="${C.INK}"/><circle cx="120" cy="-20" r="16" fill="#C9C5BC"/>
   <rect x="182" y="-84" width="18" height="18" rx="5" fill="${C.SUN}" ${S} stroke-width="4"/>`);

// ---------- home ----------
// Sofa, origin at the bottom center, about 460 wide and 230 tall.
const sofa = (x, y, s = 1, { color = '#5BB8FF', rot = 0 } = {}) => tr(x, y, s, rot,
  `<rect x="-200" y="-230" width="400" height="140" rx="40" fill="${color}" ${S} stroke-width="8"/>` +
  `<rect x="-230" y="-140" width="460" height="100" rx="30" fill="${color}" ${S} stroke-width="8"/>` +
  `<rect x="-250" y="-170" width="70" height="140" rx="30" fill="${color}" ${S} stroke-width="8"/><rect x="180" y="-170" width="70" height="140" rx="30" fill="${color}" ${S} stroke-width="8"/>` +
  line('M0 -220 L0 -110', 5) + line('M-200 -40 L-210 0 M200 -40 L210 0', 12));

// Broom, origin at the top of the handle, about 360 long.
const broom = (x, y, s = 1, rot = 0) => tr(x, y, s, rot,
  line('M0 0 L0 250', 12) + line('M0 0 L0 250', 5, '#C98B55') +
  `<path d="M-40 250 L40 250 L60 360 L-60 360 Z" fill="${C.SUN}" ${S} stroke-width="6"/>` + line('M-30 280 L-40 356 M0 280 L0 356 M30 280 L40 356', 4));

// Pickle jar, origin at the bottom center (about 210 tall). lid: true when closed.
const jar = (x, y, s = 1, { lid = true, rot = 0 } = {}) => tr(x, y, s, rot,
  `<path d="M-70 -170 Q-80 -150 -80 -120 L-80 -20 Q-80 0 -60 0 L60 0 Q80 0 80 -20 L80 -120 Q80 -150 70 -170 Z" fill="#DDF3E4" ${S} stroke-width="7"/>` +
  [[-40, -60, -10], [0, -90, 8], [38, -50, -4], [-20, -120, 14], [30, -120, -12]].map(([cx, cy, r]) => `<ellipse cx="${cx}" cy="${cy}" rx="18" ry="40" fill="#7CB342" ${S} stroke-width="4" transform="rotate(${r} ${cx} ${cy})"/>`).join('') +
  line('M50 -150 L56 -40', 6, '#fff') + (lid ? jarLid(0, -168) : ''));
const jarLid = (x, y, s = 1, rot = 0) => tr(x, y, s, rot, `<rect x="-74" y="-36" width="148" height="40" rx="10" fill="${C.ORANGE}" ${S} stroke-width="7"/>` + line('M-60 -24 L-60 -4 M-30 -24 L-30 -4 M0 -24 L0 -4 M30 -24 L30 -4 M60 -24 L60 -4', 4, C.ORANGE_DARK));

// Gold medal with a jar on it, origin at the top of the ribbon.
const medal = (x, y, s = 1, rot = 0) => tr(x, y, s, rot,
  `<path d="M-30 0 L0 90 L30 0 Z" fill="${C.PURPLE}" ${S} stroke-width="5"/>` +
  `<circle cx="0" cy="124" r="48" fill="${C.SUN}" ${S} stroke-width="7"/>` + jar(0, 150, 0.28));

// Football, origin at the center (radius 40).
const ball = (x, y, s = 1, rot = 0) => tr(x, y, s, rot,
  `<circle r="40" fill="#fff" ${S} stroke-width="7"/><path d="M0 -14 L13 -4 L8 12 L-8 12 L-13 -4 Z" fill="${C.INK}"/>` +
  line('M0 -14 L0 -38 M13 -4 L36 -12 M8 12 L22 32 M-8 12 L-22 32 M-13 -4 L-36 -12', 4));

// Juice can, origin at the bottom center.
const juiceCan = (x, y, s = 1, rot = 0) => tr(x, y, s, rot,
  `<rect x="-34" y="-120" width="68" height="120" rx="12" fill="${C.ORANGE}" ${S} stroke-width="7"/>` +
  `<circle cx="0" cy="-64" r="22" fill="${C.SUN}" ${S} stroke-width="5"/>` + `<ellipse cx="0" cy="-120" rx="34" ry="9" fill="#C9D1D9" ${S} stroke-width="5"/>`);
// Orange splash growing with p (0 to 1), origin at its center.
function splash(x, y, s = 1, p = 1) {
  let d = '';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, r = 40 + 120 * p * (0.7 + 0.3 * ((i * 37) % 5) / 4);
    d += `<circle cx="${Math.cos(a) * r}" cy="${Math.sin(a) * r}" r="${18 * (1 - 0.4 * p) + 6}" fill="${C.ORANGE}" ${S} stroke-width="4"/>`;
  }
  return tr(x, y, s, 0, `<circle r="${50 + 40 * p}" fill="${C.ORANGE}" ${S} stroke-width="5"/>` + d);
}

// Barbell with giant plates, origin at the center of the bar.
const barbell = (x, y, s = 1, rot = 0, plates = 3) => {
  let p = '';
  for (let i = 0; i < plates; i++) {
    const dx = 170 + i * 34;
    p += `<rect x="${dx}" y="-${150 - i * 18}" width="30" height="${300 - i * 36}" rx="10" fill="${C.INK}"/><rect x="${-dx - 30}" y="-${150 - i * 18}" width="30" height="${300 - i * 36}" rx="10" fill="${C.INK}"/>`;
  }
  return tr(x, y, s, rot, line('M-300 0 L300 0', 22) + line('M-300 0 L300 0', 10, '#C9D1D9') + p +
    line('M-150 -6 L-150 6 M150 -6 L150 6', 14, '#C9D1D9'));
};

// Floor mat with a big plate of rice and chicken, origin at the center.
const sufra = (x, y, s = 1) => tr(x, y, s, 0,
  `<ellipse rx="300" ry="70" fill="#C0392B" ${S} stroke-width="7"/><ellipse rx="250" ry="52" fill="none" stroke="${C.SUN}" stroke-width="8" stroke-dasharray="20 14"/>` +
  `<ellipse cy="-14" rx="140" ry="36" fill="#E0E0E0" ${S} stroke-width="6"/><path d="M-110 -18 Q0 -100 110 -18 Z" fill="#F2C14E" ${S} stroke-width="6"/>` +
  `<ellipse cx="0" cy="-54" rx="44" ry="26" fill="#C98B55" ${S} stroke-width="5"/>` +
  `<ellipse cx="-200" cy="10" rx="40" ry="14" fill="#fff" ${S} stroke-width="5"/><ellipse cx="200" cy="10" rx="40" ry="14" fill="#fff" ${S} stroke-width="5"/>`);

// Plate for offering: rice (kind 'rice') or dates ('dates'), origin at the plate center.
const plate = (x, y, s = 1, kind = 'dates', rot = 0) => tr(x, y, s, rot,
  `<ellipse rx="90" ry="24" fill="#fff" ${S} stroke-width="6"/>` +
  (kind === 'dates'
    ? [[-44, -14], [-14, -18], [16, -16], [44, -12], [-28, -30], [6, -32], [32, -28]].map(([cx, cy]) => `<ellipse cx="${cx}" cy="${cy}" rx="16" ry="11" fill="#6B3A1F" ${S} stroke-width="4"/>`).join('')
    : `<path d="M-70 -6 Q0 -70 70 -6 Z" fill="#F2C14E" ${S} stroke-width="5"/>`));

// ---------- phones and media ----------
// Phone, origin at its center. screen: markup drawn on the screen (screen is 74x132).
const phone = (x, y, s = 1, { rot = 0, cracked = false, screen = '' } = {}) => tr(x, y, s, rot,
  `<rect x="-46" y="-80" width="92" height="160" rx="16" fill="${C.INK}"/><rect x="-37" y="-68" width="74" height="132" rx="7" fill="#BFE3FF"/>` + screen +
  (cracked ? line('M-8 -66 L4 -30 L-18 -4 L10 20 L-4 62 M4 -30 L30 -40 M-18 -4 L-36 6 M10 20 L36 30', 4, '#fff') : ''));
// Pieces of a shattered phone flying out with p.
function shards(x, y, s = 1, p = 0) {
  const parts = [[-60, -90, 30], [70, -70, -40], [-90, 20, 60], [90, 40, -20], [-30, 90, 80], [40, 100, -70], [0, -110, 15]];
  return tr(x, y, s, 0, parts.map(([dx, dy, r], i) => tr(dx * p * 2.2, dy * p * 2.2 + 300 * p * p, 1, r * p * 3,
    `<path d="M-14 -18 L18 -10 L10 16 L-16 12 Z" fill="${i % 2 ? C.INK : '#BFE3FF'}" ${S} stroke-width="4"/>`)).join(''));
}
// Chat bubble with a waving hand, origin at the center.
const chatWave = (x, y, s = 1) => tr(x, y, s, 0,
  `<path d="M-120 -50 Q-120 -70 -100 -70 L100 -70 Q120 -70 120 -50 L120 30 Q120 50 100 50 L-60 50 L-96 80 L-90 50 L-100 50 Q-120 50 -120 30 Z" fill="#DCF8C6" ${S} stroke-width="6"/>` +
  hand(0, -6, 1.1));
// Cartoon hand with the fingers up (waving), origin at the palm center.
function hand(x, y, s = 1, rot = 0) {
  return tr(x, y, s, rot, [-24, -8, 8, 24].map((fx, i) => `<rect x="${fx - 7}" y="${-52 + (i === 0 || i === 3 ? 10 : 0)}" width="14" height="40" rx="7" fill="${C.SUN}" ${S} stroke-width="4"/>`).join('') +
    `<rect x="-32" y="-20" width="64" height="54" rx="22" fill="${C.SUN}" ${S} stroke-width="5"/>` + `<rect x="-52" y="-6" width="34" height="14" rx="7" fill="${C.SUN}" ${S} stroke-width="4" transform="rotate(-30 -36 0)"/>`);
}
// Notification bubble: avatar, gray lines and an icon. Origin at the center.
const bubble = (x, y, s = 1, rot = 0, color = C.GREEN, icon = 'heart') => {
  const icons = {
    heart: `<path d="M48 -6 C48 -22 70 -22 70 -6 C70 -22 92 -22 92 -6 C92 8 70 20 70 24 C70 20 48 8 48 -6 Z" fill="${C.RED}" ${S} stroke-width="4"/>`,
    play: `<path d="M60 -16 L86 0 L60 16 Z" fill="${C.ORANGE}" ${S} stroke-width="4"/>`,
    cup: karak(72, 18, 0.28, { steam: false }),
    fire: `<path d="M70 -24 Q90 0 82 14 Q74 26 62 18 Q52 6 62 -8 Q64 4 70 4 Q66 -10 70 -24 Z" fill="${C.ORANGE}" ${S} stroke-width="4"/>`,
  };
  return tr(x, y, s, rot,
    `<rect x="-120" y="-40" width="240" height="80" rx="24" fill="#fff" ${S} stroke-width="6"/>
     <circle cx="-82" cy="0" r="22" fill="${color}" ${S} stroke-width="5"/>
     ${line('M-48 -10 L28 -10', 9, '#C9C5BC')}${line('M-48 12 L6 12', 9, '#E4E0D6')}${icons[icon]}`);
};
// News microphone, origin at the bottom of the handle.
const mic = (x, y, s = 1, rot = 0, color = C.RED) => tr(x, y, s, rot,
  line('M0 0 L0 -120', 20) + `<rect x="-34" y="-110" width="68" height="40" rx="6" fill="${color}" ${S} stroke-width="5"/>` +
  `<circle cx="0" cy="-150" r="34" fill="#555" ${S} stroke-width="6"/>` + line('M-20 -160 L20 -160 M-24 -146 L24 -146 M-18 -132 L18 -132', 3, '#888'));

// ---------- lab ----------
const microscope = (x, y, s = 1) => tr(x, y, s, 0,
  `<rect x="-90" y="-30" width="180" height="30" rx="8" fill="#555" ${S} stroke-width="6"/>` +
  `<path d="M40 -30 L40 -200 Q40 -230 10 -230" fill="none" ${S} stroke-width="26"/><path d="M40 -30 L40 -200 Q40 -230 10 -230" fill="none" stroke="#DCE3EA" stroke-width="14" stroke-linecap="round"/>` +
  `<rect x="-40" y="-290" width="44" height="160" rx="12" fill="#DCE3EA" ${S} stroke-width="6" transform="rotate(-20 -18 -210)"/>` +
  `<rect x="-80" y="-110" width="120" height="16" rx="6" fill="#999" ${S} stroke-width="5"/>`);
const flask = (x, y, s = 1, color = '#7FE0A0') => tr(x, y, s, 0,
  `<path d="M-14 -120 L14 -120 L14 -70 L56 0 L-56 0 L-14 -70 Z" fill="#F4F7FA" ${S} stroke-width="6"/><path d="M-40 -26 L40 -26 L56 0 L-56 0 Z" fill="${color}"/>` +
  `<path d="M-14 -120 L14 -120 L14 -70 L56 0 L-56 0 L-14 -70 Z" fill="none" ${S} stroke-width="6"/>`);
// Monitor with a line graph; level 0..1 makes the line climb, over 1 it shoots off the top.
function monitor(x, y, s = 1, level = 0.3, t = 0) {
  let d = 'M-150 40';
  for (let i = 1; i <= 12; i++) { const px = -150 + i * 25; const py = 40 - Math.min(140, (i / 12) * 120 * level) + 8 * Math.sin(i * 1.7 + t * 6); d += ` L${px} ${py}`; }
  return tr(x, y, s, 0, `<rect x="-180" y="-110" width="360" height="190" rx="14" fill="${C.INK}"/><rect x="-166" y="-96" width="332" height="162" rx="6" fill="#0E2A1E"/>` +
    line(d, 6, level > 1 ? C.RED : '#7FE0A0') + line('M-20 80 L-40 120 M20 80 L40 120 M-60 120 L60 120', 10));
}

// ---------- broken things ----------
const spoon = (x, y, s = 1, bend = 0, rot = 0) => tr(x, y, s, rot,
  line(`M0 0 Q${60 * bend} -60 ${100 * bend} ${-110 + 30 * bend}`, 14, C.INK) + line(`M0 0 Q${60 * bend} -60 ${100 * bend} ${-110 + 30 * bend}`, 6, '#C9D1D9') +
  `<ellipse cx="0" cy="22" rx="24" ry="34" fill="#C9D1D9" ${S} stroke-width="6"/>`);
// Bed, origin at the bottom center. broken: 0..1 collapses the legs.
const bed = (x, y, s = 1, broken = 0) => tr(x, y, s, 0,
  `<rect x="-260" y="${-150 + 70 * broken}" width="40" height="${150 - 70 * broken}" fill="#C98B55" ${S} stroke-width="6"/>` +
  `<rect x="-240" y="${-110 + 80 * broken}" width="480" height="70" rx="12" fill="#C98B55" ${S} stroke-width="7" transform="rotate(${8 * broken} 0 ${-80 + 80 * broken})"/>` +
  `<rect x="-230" y="${-150 + 80 * broken}" width="460" height="50" rx="18" fill="#fff" ${S} stroke-width="6" transform="rotate(${8 * broken} 0 ${-80 + 80 * broken})"/>` +
  `<rect x="-210" y="${-180 + 80 * broken}" width="110" height="40" rx="16" fill="#BFE3FF" ${S} stroke-width="5" transform="rotate(${8 * broken} 0 ${-80 + 80 * broken})"/>` +
  (broken < 0.5 ? line('M-220 -40 L-220 0 M220 -40 L220 0', 14) : line('M-240 -10 L-180 0 M200 -6 L250 0', 12)));

// ---------- kitchen and food ----------
const milkCarton = (x, y, s = 1, rot = 0) => tr(x, y, s, rot,
  `<path d="M-40 -150 L40 -150 L40 0 L-40 0 Z" fill="#fff" ${S} stroke-width="6"/><path d="M-40 -150 L0 -190 L40 -150 Z" fill="#5BB8FF" ${S} stroke-width="6"/>` +
  `<path d="M-40 -110 Q0 -90 40 -110 L40 -60 L-40 -60 Z" fill="#5BB8FF"/>` + `<path d="M-40 -150 L40 -150 L40 0 L-40 0 Z" fill="none" ${S} stroke-width="6"/>`);
const teaBox = (x, y, s = 1, rot = 0) => tr(x, y, s, rot,
  `<rect x="-50" y="-110" width="100" height="110" rx="8" fill="${C.RED}" ${S} stroke-width="6"/>` +
  `<path d="M0 -90 Q30 -60 0 -24 Q-30 -60 0 -90 Z" fill="${C.GREEN}" ${S} stroke-width="4"/>` + line('M0 -86 L0 -28', 3));
const cardamom = (x, y, s = 1, rot = 0) => tr(x, y, s, rot,
  [[-26, 0, -20], [0, -10, 10], [26, 2, 30]].map(([cx, cy, r]) => `<ellipse cx="${cx}" cy="${cy}" rx="16" ry="30" fill="#8BC34A" ${S} stroke-width="5" transform="rotate(${r} ${cx} ${cy})"/>`).join(''));
const sugar = (x, y, s = 1, rot = 0) => tr(x, y, s, rot,
  [[-30, 0], [30, 0], [0, -50]].map(([cx, cy]) => `<rect x="${cx - 26}" y="${cy - 26}" width="52" height="52" rx="6" fill="#fff" ${S} stroke-width="5"/>`).join(''));
const stove = (x, y, s = 1, flame = 0) => tr(x, y, s, 0,
  `<rect x="-180" y="-40" width="360" height="40" rx="8" fill="#555" ${S} stroke-width="6"/>` +
  [-90, 90].map((fx) => `<path d="M${fx - 40} -40 Q${fx - 30} ${-80 - 14 * flame} ${fx - 12} -52 Q${fx} ${-96 - 20 * flame} ${fx + 12} -52 Q${fx + 30} ${-80 - 14 * flame} ${fx + 40} -40 Z" fill="#5BB8FF" ${S} stroke-width="4"/>`).join(''));

// ---------- radio and weather ----------
const radio = (x, y, s = 1, loud = 0) => tr(x, y, s, 0,
  line('M60 -150 L110 -230', 7) + `<rect x="-130" y="-150" width="260" height="150" rx="20" fill="${C.ORANGE}" ${S} stroke-width="7"/>` +
  `<circle cx="-60" cy="-75" r="${44 + 6 * loud}" fill="#555" ${S} stroke-width="6"/><circle cx="-60" cy="-75" r="16" fill="${C.INK}"/>` +
  `<rect x="10" y="-120" width="90" height="40" rx="6" fill="#FFF3D1" ${S} stroke-width="5"/>` + line('M40 -116 L40 -84', 4, C.RED) +
  `<circle cx="34" cy="-40" r="14" fill="#fff" ${S} stroke-width="5"/><circle cx="80" cy="-40" r="14" fill="#fff" ${S} stroke-width="5"/>` +
  (loud > 0.1 ? line('M-160 -110 Q-180 -75 -160 -40 M-190 -130 Q-220 -75 -190 -20', 6, C.INK) : ''));

// The haboob: a towering wall of dust rolling in from the left. It covers x < front,
// its lumpy top is at `top`, it reaches down to `base`. t makes the lumps roll.
function haboob(front, top, base, t = 0, alpha = 1) {
  const cols = ['#C98A45', '#B97A3A', '#D59A52'];
  let back = '', lumps = '';
  // The front edge: a column of big rolling lumps.
  const n = 6, h = base - top;
  for (let i = 0; i < n; i++) {
    const y = top + 60 + (i / (n - 1)) * (h - 60), r = 110 + 30 * Math.sin(i * 1.7 + t * 0.9), x = front - r * 0.6 + 24 * Math.sin(t * 1.3 + i * 2);
    lumps += `<circle cx="${x}" cy="${y}" r="${r}" fill="${cols[i % 3]}" ${S} stroke-width="8"/>`;
  }
  // The top edge.
  const m = Math.max(3, Math.ceil((front + 400) / 190));
  for (let i = 0; i < m; i++) {
    const x = -400 + i * 190 + 20 * Math.sin(t + i), r = 120 + 26 * Math.sin(i * 2.3 + t * 0.8);
    back += `<circle cx="${x}" cy="${top + 70 + 16 * Math.sin(t * 1.2 + i)}" r="${r}" fill="${cols[(i + 1) % 3]}" ${S} stroke-width="8"/>`;
  }
  let swirls = '';
  for (let i = 0; i < 9; i++) {
    const sx = -200 + (i % 3) * ((front + 100) / 3) + 40 * Math.sin(t + i), sy = top + 150 + Math.floor(i / 3) * ((h - 150) / 3);
    if (sx < front - 120) swirls += line(`M${sx - 70} ${sy} Q${sx} ${sy - 56} ${sx + 70} ${sy} Q${sx + 24} ${sy + 34} ${sx - 12} ${sy + 8}`, 7, '#9A5F27');
  }
  return `<g opacity="${alpha}">` + back + `<rect x="-400" y="${top + 60}" width="${front + 360}" height="${h}" fill="#B97A3A" ${S} stroke-width="8"/>` +
    back.replace(/stroke-width="8"/g, 'stroke-width="0"') + lumps + `<rect x="-400" y="${top + 90}" width="${front + 300}" height="${h}" fill="#B97A3A"/>` + swirls + `</g>`;
}
// Rain cloud, origin at the center.
const cloud = (x, y, s = 1, color = '#8E9BB0') => tr(x, y, s, 0,
  `<path d="M-160 40 Q-200 40 -200 0 Q-200 -50 -140 -50 Q-130 -110 -60 -100 Q-20 -150 50 -110 Q120 -130 140 -60 Q200 -60 200 0 Q200 40 160 40 Z" fill="${color}" ${S} stroke-width="7"/>`);
// Falling rain over the whole frame (W x H), from a fixed seed.
function rain(t, W, H, n = 70, amount = 1) {
  let s = '', seed = 11;
  const r = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < n * amount; i++) {
    const x0 = r() * (W + 200) - 100, y0 = r() * H, sp = 900 + r() * 500, y = (y0 + sp * t) % (H + 100) - 50, x = x0 - 0.25 * y;
    s += line(`M${x} ${y} L${x - 10} ${y + 40}`, 5, '#5BB8FF');
  }
  return s;
}

// ---------- effects and icons ----------
// Orange glow around Stiko showing his power; k grows it, t makes it pulse.
function aura(x, y, k = 1, t = 0) {
  if (k <= 0) return '';
  const r = 180 + 90 * k + 14 * Math.sin(t * 8);
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.SUN}" opacity="${0.16 + 0.04 * Math.min(k, 3)}"/>` +
    `<circle cx="${x}" cy="${y}" r="${r * 0.8}" fill="${C.ORANGE}" opacity="${0.12 + 0.03 * Math.min(k, 3)}"/>` +
    [0, 1, 2, 3, 4, 5].map((i) => {
      const a = i * 60 + t * 90, rr = r * 1.02;
      return line(`M${x + Math.cos(a * Math.PI / 180) * rr} ${y + Math.sin(a * Math.PI / 180) * rr} l${Math.cos(a * Math.PI / 180) * 30} ${Math.sin(a * Math.PI / 180) * 30}`, 8, C.ORANGE);
    }).join('');
}
const sparkle = (x, y, s = 1, rot = 0) => tr(x, y, s, rot, `<path d="M0 -40 Q6 -6 40 0 Q6 6 0 40 Q-6 6 -40 0 Q-6 -6 0 -40 Z" fill="${C.SUN}" ${S} stroke-width="5"/>`);
const heart = (x, y, s = 1) => tr(x, y, s, 0, `<path d="M0 30 C-60 -10 -40 -60 0 -30 C40 -60 60 -10 0 30 Z" fill="${C.RED}" ${S} stroke-width="6"/>`);
const question = (x, y, s = 1, color = C.ORANGE) => txt(x, y, 160 * s, color, '؟');
const exclaim = (x, y, s = 1, color = C.RED) => txt(x, y, 160 * s, color, '!');
const note = (x, y, s = 1, rot = 0) => tr(x, y, s, rot, `<ellipse cx="0" cy="0" rx="16" ry="12" fill="${C.INK}" transform="rotate(-20)"/>` + line('M14 -4 L14 -60 L36 -50', 6));
const zzz = (x, y, s = 1) => tr(x, y, s, 0, txt(0, 0, 60, '#fff', 'z') + txt(40, -50, 80, '#fff', 'z') + txt(90, -110, 100, '#fff', 'z'));
const moonIcon = (x, y, s = 1) => tr(x, y, s, 0, `<circle r="70" fill="#FFF1B8" ${S} stroke-width="6"/><circle cx="34" cy="-20" r="62" fill="#18204A"/>`);
const strainLines = (x, y, s = 1) => tr(x, y, s, 0, line('M-90 -40 L-120 -60 M-96 0 L-130 0 M-90 40 L-120 60 M90 -40 L120 -60 M96 0 L130 0 M90 40 L120 60', 7));
const speedLines = (x, y, s = 1, dir = 1) => tr(x, y, s, 0, line(`M0 -60 L${dir * 160} -60 M20 0 L${dir * 220} 0 M0 60 L${dir * 160} 60`, 8, '#fff') + line(`M0 -60 L${dir * 160} -60 M20 0 L${dir * 220} 0 M0 60 L${dir * 160} 60`, 3, C.INK));
// Expanding ring (shockwave), p from 0 to 1.
const ring = (x, y, r, w, alpha) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="${w}" opacity="${alpha}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${C.SUN}" stroke-width="${w * 0.4}" opacity="${alpha}"/>`;
const camFlash = (x, y, s = 1, a = 1) => tr(x, y, s, 0, `<path d="M0 -50 L12 -12 L50 0 L12 12 L0 50 L-12 12 L-50 0 L-12 -12 Z" fill="#fff" opacity="${a}"/>`);
// Water tank and satellite dish for rooftops, origin at the bottom center.
const waterTank = (x, y, s = 1) => tr(x, y, s, 0,
  line('M-80 0 L-70 -90 M80 0 L70 -90', 12) + `<rect x="-140" y="-220" width="280" height="140" rx="70" fill="#7EC8F2" ${S} stroke-width="8"/>` +
  `<ellipse cx="96" cy="-150" rx="34" ry="66" fill="#A8DCF7" ${S} stroke-width="6"/>` + line('M-60 -214 L-60 -86 M0 -218 L0 -82', 4, '#5BA8D6'));
const dish = (x, y, s = 1) => tr(x, y, s, 0, line('M0 0 L0 -80', 10) + `<path d="M-70 -150 Q0 -40 70 -150 Z" fill="#E4E0D6" ${S} stroke-width="7" transform="rotate(-20 0 -110)"/>`);

// HUD badge in the top right: a cup with the cup count, and how many times stronger.
// cups: count shown on the cup (or ''), mult: text such as '×٨', pop: 0..1 for a bounce.
function badge(W, cups, mult, pop = 0, { hot = false } = {}) {
  const s = 1 + 0.18 * Math.sin(Math.PI * Math.min(1, pop));
  const long = mult.length > 8, size = long ? 56 : mult.length > 5 ? 64 : 80;
  // A long number (over a million) gets a wider badge that grows to the left.
  const x0 = long ? -330 : -205, w = long ? 535 : 410;
  return tr(W - 250, 110, s, 0,
    `<rect x="${x0}" y="-70" width="${w}" height="140" rx="40" fill="${hot ? C.ORANGE : '#fff'}" ${S} stroke-width="8"/>` +
    karak(140, 46, 0.6, { steam: false }) +
    (cups !== '' ? `<circle cx="96" cy="30" r="30" fill="${C.PURPLE}" ${S} stroke-width="5"/>` + txt(96, 50, 46, '#fff', cups) : '') +
    txtL(long ? -110 : -50, 30, size, hot ? '#fff' : C.ORANGE, mult));
}
// A label chip at the top center (for «قبل أسبوع» and «اليوم»).
const chip = (W, label, a = 1) => `<g opacity="${a}">` + `<rect x="${W / 2 - 230}" y="40" width="460" height="110" rx="36" fill="${C.ORANGE}" ${S} stroke-width="7"/>` + txt(W / 2, 118, 70, '#fff', label) + `</g>`;

const toArabic = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

module.exports = {
  SHMAGH, txt, txtL, tr, karak, pot, cafeteria, chair, gasCylinder, milkTank, car, doorPiece, sofa, broom, jar, jarLid, medal, ball, juiceCan, splash,
  barbell, sufra, plate, phone, shards, chatWave, hand, bubble, mic, microscope, flask, monitor, spoon, bed, milkCarton, teaBox, cardamom, sugar,
  stove, radio, haboob, cloud, rain, aura, sparkle, heart, question, exclaim, note, zzz, moonIcon, strainLines, speedLines, ring, camFlash,
  waterTank, dish, badge, chip, toArabic,
};
