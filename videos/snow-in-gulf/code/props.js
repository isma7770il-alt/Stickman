// Props for the scenes. Each returns markup in its own units, origin noted per prop.
const { C, S, line, g } = require('./lib');

// Snowflake centered at the origin.
const flake = (x, y, s = 1, rot = 0) => g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,
  [0, 60, 120].map((r) => g(`rotate(${r})`, line('M0 -22 L0 22 M0 -14 L-7 -20 M0 -14 L7 -20 M0 14 L-7 20 M0 14 L7 20', 9) + line('M0 -22 L0 22 M0 -14 L-7 -20 M0 14 L7 20', 4, '#BFE3FF'))).join(''));
// Scatter of flakes from a fixed list so every render is identical.
const snowfall = (pts) => pts.map(([x, y, s, r]) => flake(x, y, s, r)).join('');

// Snow on the ground from y to the bottom of a 1080x1920 frame.
const snowGround = (y) => `<path d="M-20 ${y + 30} Q180 ${y - 20} 360 ${y + 10} Q560 ${y + 40} 740 ${y} Q920 ${y - 30} 1100 ${y + 20} L1100 1940 L-20 1940 Z" fill="${C.SNOW}" ${S} stroke-width="7"/>`;

const sun = (x, y, r = 110) => {
  let rays = '';
  for (let i = 0; i < 12; i++) rays += g(`rotate(${i * 30})`, `<path d="M0 ${-r - 22} L0 ${-r - 62}" ${S} stroke-width="22"/><path d="M0 ${-r - 22} L0 ${-r - 62}" stroke="${C.SUN}" stroke-width="10" stroke-linecap="round"/>`);
  return g(`translate(${x} ${y})`, rays + `<circle r="${r}" fill="${C.SUN}" ${S} stroke-width="8"/>` + line(`M${-r * 0.4} ${r * 0.15} Q0 ${r * 0.45} ${r * 0.4} ${r * 0.15}`, 7) + `<circle cx="${-r * 0.32}" cy="${-r * 0.15}" r="${r * 0.08}" fill="${C.INK}"/><circle cx="${r * 0.32}" cy="${-r * 0.15}" r="${r * 0.08}" fill="${C.INK}"/>`);
};

// Thermometer, origin at the bulb center, height about 520.
const thermometer = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`,
  `<rect x="-34" y="-500" width="68" height="480" rx="34" fill="#fff" ${S} stroke-width="8"/>
   <rect x="-14" y="-470" width="28" height="460" rx="14" fill="${C.RED}"/>
   <circle r="58" fill="${C.RED}" ${S} stroke-width="8"/>
   ${line('M34 -420 L58 -420 M34 -340 L52 -340 M34 -260 L58 -260 M34 -180 L52 -180 M34 -100 L58 -100', 6)}`);

const heatWaves = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`, line('M0 0 Q12 -16 0 -32 Q-12 -48 0 -64 M40 10 Q52 -6 40 -22 Q28 -38 40 -54 M-40 10 Q-28 -6 -40 -22 Q-52 -38 -40 -54', 6, '#F2A33A'));

// Side-view car, origin at the bottom center between the wheels.
const car = (x, y, s = 1, color = '#3FA7F5', rot = 0, open = false) => g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,
  `<path d="M-190 -40 Q-196 -100 -150 -106 L-100 -110 L-60 -170 Q-50 -182 -30 -182 L80 -182 Q100 -182 112 -168 L150 -112 L176 -108 Q200 -102 200 -70 L200 -40 Q200 -20 180 -20 L-170 -20 Q-190 -20 -190 -40 Z" fill="${color}" ${S} stroke-width="8"/>
   <path d="M-44 -116 L-18 -164 L30 -164 L30 -116 Z M48 -116 L48 -164 L92 -164 L122 -116 Z" fill="#BFE3FF" ${S} stroke-width="6"/>
   ${open ? `<path d="M30 -112 L110 -150 L116 -40 L36 -30 Z" fill="${color}" ${S} stroke-width="7"/>` : line('M38 -112 L38 -30', 5)}
   <circle cx="-110" cy="-20" r="40" fill="${C.INK}"/><circle cx="-110" cy="-20" r="16" fill="#C9C5BC"/>
   <circle cx="120" cy="-20" r="40" fill="${C.INK}"/><circle cx="120" cy="-20" r="16" fill="#C9C5BC"/>
   <rect x="182" y="-84" width="18" height="18" rx="5" fill="${C.SUN}" ${S} stroke-width="4"/>
   <path d="M120 -192 Q140 -220 170 -214" fill="none" stroke="${C.SNOW_EDGE}" stroke-width="0"/>
   <path d="M-40 -182 Q20 -206 92 -182 Z" fill="${C.SNOW}" ${S} stroke-width="5"/>`);

// Notification bubble: avatar circle, an icon and gray lines (no text). Origin at the center.
const bubble = (x, y, s = 1, rot = 0, color = '#3FB27F', icon = 'heart') => {
  const icons = {
    heart: `<path d="M48 -6 C48 -22 70 -22 70 -6 C70 -22 92 -22 92 -6 C92 8 70 20 70 24 C70 20 48 8 48 -6 Z" fill="${C.RED}" ${S} stroke-width="4"/>`,
    flake: g('translate(70 0) scale(0.7)', line('M0 -22 L0 22 M-19 -11 L19 11 M-19 11 L19 -11', 7, C.SNOW_EDGE)),
    play: `<path d="M60 -16 L86 0 L60 16 Z" fill="${C.ORANGE}" ${S} stroke-width="4"/>`,
  };
  return g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,
    `<rect x="-120" y="-40" width="240" height="80" rx="24" fill="#fff" ${S} stroke-width="6"/>
     <circle cx="-82" cy="0" r="22" fill="${color}" ${S} stroke-width="5"/>
     ${line('M-48 -10 L28 -10', 9, '#C9C5BC')}${line('M-48 12 L6 12', 9, '#E4E0D6')}${icons[icon]}`);
};

// Phone held at chest height, origin at its center.
const phone = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`,
  `<rect x="-46" y="-80" width="92" height="160" rx="16" fill="${C.INK}"/><rect x="-37" y="-68" width="74" height="132" rx="7" fill="#BFE3FF"/>
   ${line('M-62 -96 L-74 -110 M62 -96 L74 -110 M0 -100 L0 -118', 6)}`);

// Wardrobe, origin at the bottom center.
const wardrobe = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`,
  `<rect x="-150" y="-620" width="300" height="620" rx="12" fill="#C98B55" ${S} stroke-width="8"/>
   <rect x="-126" y="-596" width="252" height="572" rx="6" fill="#8A5A33" ${S} stroke-width="6"/>
   ${line('M-126 -420 L126 -420 M-126 -230 L126 -230', 7)}${line('M-110 -560 L110 -560', 6)}
   <path d="M-150 -620 L-236 -580 L-236 -40 L-150 0 Z" fill="#D9A06A" ${S} stroke-width="8"/>
   <path d="M150 -620 L236 -580 L236 -40 L150 0 Z" fill="#D9A06A" ${S} stroke-width="8"/>
   <circle cx="-214" cy="-310" r="9" fill="${C.INK}"/><circle cx="214" cy="-310" r="9" fill="${C.INK}"/>`);

const shorts = (x, y, s = 1, rot = 0, color = '#3FA7F5') => g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,
  `<path d="M-60 -50 L60 -50 L70 40 L14 40 L0 -4 L-14 40 L-70 40 Z" fill="${color}" ${S} stroke-width="7"/>${line('M-60 -34 L60 -34', 5)}`);
const tshirt = (x, y, s = 1, rot = 0, color = C.SUN) => g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,
  `<path d="M-30 -60 Q0 -44 30 -60 L80 -34 L62 2 L44 -6 L44 60 L-44 60 L-44 -6 L-62 2 L-80 -34 Z" fill="${color}" ${S} stroke-width="7"/>`);
const flipflop = (x, y, s = 1, rot = 0) => g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,
  `<ellipse rx="30" ry="62" fill="${C.ORANGE}" ${S} stroke-width="7"/>${line('M0 -36 L-24 6 M0 -36 L24 6', 8)}`);

// Window with snow outside, origin at the center.
const snowWindow = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`,
  `<rect x="-160" y="-190" width="320" height="380" rx="10" fill="#DCEEFF" ${S} stroke-width="9"/>
   ${line('M0 -190 L0 190 M-160 0 L160 0', 9)}
   ${[[-90, -120], [70, -90], [-60, 60], [90, 110], [-110, 150], [20, -40]].map(([fx, fy]) => g(`translate(${fx} ${fy}) scale(0.7)`, line('M0 -22 L0 22 M-19 -11 L19 11 M-19 11 L19 -11', 8, '#fff'))).join('')}
   <path d="M-160 150 Q-80 120 0 150 Q80 176 160 140 L160 190 L-160 190 Z" fill="#fff" ${S} stroke-width="6"/>`);

// Karak paper cup, origin at the bottom center.
const karak = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`,
  `<path d="M-44 -120 L44 -120 L34 0 L-34 0 Z" fill="#fff" ${S} stroke-width="7"/>
   <path d="M-41 -84 L41 -84 L38 -50 L-38 -50 Z" fill="${C.ORANGE}"/>${line('M-41 -84 L41 -84 M-38 -50 L38 -50', 5)}
   <ellipse cx="0" cy="-120" rx="48" ry="12" fill="${C.TEA}" ${S} stroke-width="6"/>
   ${line('M-16 -146 Q-28 -166 -16 -186 M12 -146 Q0 -170 12 -194', 6, '#BDB7AC')}`);

// Kiosk with a striped awning and a cup icon instead of a sign; origin at the bottom center.
const kiosk = (x, y, s = 1) => {
  let stripes = '';
  for (let i = 0; i < 6; i++) stripes += `<path d="M${-200 + i * 66.6} -420 L${-133.4 + i * 66.6} -420 L${-133.4 + i * 66.6} -360 Q${-166.7 + i * 66.6} -330 ${-200 + i * 66.6} -360 Z" fill="${i % 2 ? '#fff' : C.ORANGE}" ${S} stroke-width="6"/>`;
  return g(`translate(${x} ${y}) scale(${s})`,
    `<rect x="-190" y="-360" width="380" height="360" fill="#F4EBDD" ${S} stroke-width="8"/>
     <rect x="-150" y="-310" width="300" height="140" rx="8" fill="#5B3A22" ${S} stroke-width="6"/>
     <rect x="-210" y="-170" width="420" height="40" rx="8" fill="${C.ORANGE_DARK}" ${S} stroke-width="7"/>
     ${stripes}
     <circle cx="0" cy="-500" r="74" fill="#fff" ${S} stroke-width="8"/>${karak(0, -456, 0.55)}
     ${line('M0 -426 L0 -420', 8)}`);
};

module.exports = { flake, snowfall, snowGround, sun, thermometer, heatWaves, car, bubble, phone, wardrobe, shorts, tshirt, flipflop, snowWindow, karak, kiosk };

// ---------- props for scenes 6 to 10 ----------
const SHMAGH = `<defs><pattern id="shmagh" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#fff"/><path d="M0 0 L18 18 M18 0 L0 18" stroke="${C.RED}" stroke-width="3.5"/></pattern></defs>`;
const agal = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.2}" fill="none" stroke="${C.INK}" stroke-width="9"/><ellipse cx="${cx}" cy="${cy + 12}" rx="${rx}" ry="${rx * 0.2}" fill="none" stroke="${C.INK}" stroke-width="9"/>`;
const finjan = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`,
  `<path d="M-22 -30 L22 -30 L16 0 L-16 0 Z" fill="#fff" ${S} stroke-width="6"/>${line('M-21 -22 L21 -22', 5, C.ORANGE)}${line('M-6 -42 Q-12 -54 -6 -64 M8 -42 Q2 -56 8 -68', 4, '#BDB7AC')}`);

// Snowman wearing a ghutra and agal, holding a finjan. Origin at the bottom center. Needs SHMAGH defs.
const snowman = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`,
  line('M60 -300 L170 -380 M150 -366 L176 -340 M-60 -290 L-170 -250 L-196 -300', 10, '#8A5A33') + finjan(-196, -300, 1.2) +
  `<circle cy="-110" r="110" fill="#fff" ${S} stroke-width="8"/><circle cy="-280" r="80" fill="#fff" ${S} stroke-width="8"/>
   <path d="M60 -150 Q70 -60 20 -10" fill="none" stroke="${C.SNOW_EDGE}" stroke-width="10" stroke-linecap="round"/>
   <circle cy="-300" r="9" fill="${C.INK}"/><circle cy="-260" r="9" fill="${C.INK}"/><circle cy="-140" r="10" fill="${C.INK}"/>
   <circle cy="-410" r="62" fill="#fff" ${S} stroke-width="8"/>
   <ellipse cx="-22" cy="-398" rx="7" ry="10" fill="${C.INK}"/><ellipse cx="22" cy="-398" rx="7" ry="10" fill="${C.INK}"/>
   <path d="M0 -386 L44 -378 L0 -370 Z" fill="${C.ORANGE}" ${S} stroke-width="4"/>
   ${line('M-20 -356 Q0 -344 20 -356', 6)}
   <path d="M-66 -420 C-66 -500 66 -500 66 -420 L94 -318 L62 -326 L52 -404 Q0 -424 -52 -404 L-62 -326 L-94 -318 Z" fill="url(#shmagh)" ${S} stroke-width="7"/>
   ${agal(0, -464, 50)}`);

// Melted snowman: a puddle with the carrot and coal floating. Origin at the puddle center.
const puddle = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`,
  `<ellipse rx="240" ry="48" fill="#BFE3FF" ${S} stroke-width="7"/><ellipse cx="-60" cy="-14" rx="70" ry="22" fill="#fff" ${S} stroke-width="5"/>
   <path d="M60 -6 L120 2 L60 10 Z" fill="${C.ORANGE}" ${S} stroke-width="4"/>
   <circle cx="-150" cy="4" r="9" fill="${C.INK}"/><circle cx="160" cy="-10" r="9" fill="${C.INK}"/><circle cx="20" cy="18" r="9" fill="${C.INK}"/>
   ${line('M-150 -20 L-180 -60 M-170 -44 L-190 -40', 8, '#8A5A33')}`);

// Ghutra and agal held in both hands (Stiko units, hands at about +-29, 222).
const heldGhutra = () => `<path d="M-46 206 L46 206 L62 310 Q0 330 -62 310 Z" fill="url(#shmagh)" ${S} stroke-width="6"/>${agal(0, 196, 46)}`;

// Camel sliding on ice, head turned to the camera. Origin at the ground center.
const camel = (x, y, s = 1) => {
  const leg = (d) => `<path d="${d}" fill="none" ${S} stroke-width="40"/><path d="${d}" fill="none" stroke="${C.SAND}" stroke-width="26" stroke-linecap="round"/>`;
  return g(`translate(${x} ${y}) scale(${s})`,
    line('M-330 -260 L-250 -260 M-360 -200 L-260 -200 M-320 -140 L-250 -140', 8, '#C9C5BC') +
    leg('M-110 -240 L-230 -24') + leg('M120 -240 L240 -24') +
    `<path d="M-100 -370 Q-10 -540 80 -380 Z" fill="${C.SAND}" ${S} stroke-width="8"/>
     <ellipse cy="-300" rx="200" ry="110" fill="${C.SAND}" ${S} stroke-width="8"/>
     ${line('M-196 -320 Q-236 -290 -226 -240', 8)}` +
    leg('M-70 -230 L-140 -20') + leg('M80 -230 L150 -20') +
    `<ellipse cx="-236" cy="-16" rx="30" ry="14" fill="${C.SAND_DARK}" ${S} stroke-width="6"/><ellipse cx="246" cy="-16" rx="30" ry="14" fill="${C.SAND_DARK}" ${S} stroke-width="6"/>
     <ellipse cx="-146" cy="-14" rx="30" ry="14" fill="${C.SAND_DARK}" ${S} stroke-width="6"/><ellipse cx="156" cy="-14" rx="30" ry="14" fill="${C.SAND_DARK}" ${S} stroke-width="6"/>` +
    `<path d="M140 -340 Q190 -420 230 -500" fill="none" ${S} stroke-width="74"/><path d="M140 -340 Q190 -420 230 -500" fill="none" stroke="${C.SAND}" stroke-width="58" stroke-linecap="round"/>
     <ellipse cx="200" cy="-602" rx="16" ry="26" fill="${C.SAND}" ${S} stroke-width="6" transform="rotate(-30 200 -602)"/><ellipse cx="302" cy="-602" rx="16" ry="26" fill="${C.SAND}" ${S} stroke-width="6" transform="rotate(30 302 -602)"/>
     <ellipse cx="250" cy="-560" rx="72" ry="78" fill="${C.SAND}" ${S} stroke-width="8"/>
     <ellipse cx="250" cy="-506" rx="50" ry="34" fill="#F0D29A" ${S} stroke-width="6"/>
     <ellipse cx="234" cy="-506" rx="5" ry="8" fill="${C.INK}"/><ellipse cx="266" cy="-506" rx="5" ry="8" fill="${C.INK}"/>
     <ellipse cx="226" cy="-576" rx="10" ry="16" fill="${C.INK}"/><ellipse cx="274" cy="-576" rx="10" ry="16" fill="${C.INK}"/>
     <circle cx="229" cy="-582" r="3.5" fill="#fff"/><circle cx="277" cy="-582" r="3.5" fill="#fff"/>
     ${line('M206 -608 Q224 -620 242 -610 M258 -610 Q276 -620 294 -608', 6)}
     ${line('M-260 4 L-120 4 M100 4 L280 4', 6, C.SNOW_EDGE)}`);
};

// Split air conditioner blowing cold air, origin at its center.
const airCon = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`,
  line('M-150 110 Q-170 170 -150 230 Q-130 290 -150 350 M0 110 Q-20 180 0 250 Q20 320 0 390 M150 110 Q130 170 150 230 Q170 290 150 350', 9, '#5BB8FF') +
  `<rect x="-280" y="-90" width="560" height="180" rx="40" fill="#fff" ${S} stroke-width="9"/>
   <rect x="-230" y="40" width="460" height="22" rx="11" fill="#E4E0D6" ${S} stroke-width="6"/>
   <circle cx="220" cy="-40" r="10" fill="#3FB27F"/>`);

// Blanket wrapped around Stiko from the neck down (Stiko units).
const blanket = () => {
  let dots = '';
  [[-60, 160], [20, 140], [70, 220], [-30, 240], [40, 300], [-80, 300], [90, 140]].forEach(([dx, dy]) => { dots += `<circle cx="${dx}" cy="${dy}" r="9" fill="#fff" opacity="0.85"/>`; });
  return `<path d="M-70 86 Q-160 170 -140 350 Q0 370 140 350 Q160 170 70 86 Q0 110 -70 86 Z" fill="#3FA7F5" ${S} stroke-width="8"/>${dots}
    ${line('M-60 100 Q-20 200 -40 340 M50 110 Q70 220 30 344', 5, '#2C86CF')}
    <path d="M-80 84 Q0 120 80 84 Q60 130 0 132 Q-60 130 -80 84 Z" fill="#2C86CF" ${S} stroke-width="6"/>`;
};

module.exports = Object.assign(module.exports, { SHMAGH, snowman, puddle, heldGhutra, camel, airCon, blanket, finjan });
