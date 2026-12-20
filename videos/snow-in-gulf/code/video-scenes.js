// Animated versions of the ten scenes. Each scene is a function (t, d) -> SVG markup,
// where t is the time in seconds since the scene started and d is its length.
const { C, line, g, stiko, drop, head, legs, POSES, lerpPose } = require('./lib');
const P = require('./props');
const B = require('./bg');
const { person } = require('./people');
const { camel } = require('./camel');

// ---------- timing helpers ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, p) => a + (b - a) * p;
const E = {
  inOut: (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2),
  out: (p) => 1 - Math.pow(1 - p, 3),
  in: (p) => p * p * p,
  back: (p) => 1 + 2.70158 * Math.pow(p - 1, 3) + 1.70158 * Math.pow(p - 1, 2),
};
const wave = (t, f, a, ph = 0) => a * Math.sin(2 * Math.PI * (f * t + ph));
const bounce = (t, f, a, ph = 0) => -a * Math.abs(Math.sin(Math.PI * (f * t + ph)));

// ---------- drawing helpers ----------
const at = (x, y, s, body) => g(`translate(${x} ${y}) scale(${s})`, body);
const scaleAt = (x, y, sx, sy, body) => g(`translate(${x} ${y}) scale(${sx} ${sy}) translate(${-x} ${-y})`, body);
const rotAt = (deg, x, y, body) => g(`rotate(${deg} ${x} ${y})`, body);
const fade = (o, body) => `<g opacity="${clamp(o)}">${body}</g>`;
const stikoOn = (x, groundY, s, o) => at(x, groundY - 362 * s, s, stiko(o));
const personOn = (x, groundY, s, type, face, pose) => at(x, groundY - 362 * s, s, person(type, face, pose));
const shadow = (x, y, rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.14}" fill="#000" fill-opacity="0.14"/>`;
const shiverMark = (x, y, s = 1) => at(x, y, s, line('M-20 0 L-8 14 L-20 28 L-8 42 M20 0 L8 14 L20 28 L8 42', 6));
const blinkOn = (t) => Math.floor(t * 5) % 2 === 0;
// Camera: show the world point (cx, cy) at the frame center, zoomed by k.
const cam = (k, cx, cy, body) => g(`translate(540 960) scale(${k}) translate(${-cx} ${-cy})`, body);

// Seeded random numbers so every frame agrees on the flakes.
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function snow(t, n = 22, seed = 7, big = 1) {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const x0 = r() * 1080, y0 = r() * 2120, sp = 90 + r() * 110, sc = (0.45 + r() * 0.6) * big, rot = r() * 60, ph = r();
    const y = ((y0 + sp * t) % 2120) - 100;
    s += P.flake(x0 + wave(t, 0.25, 26, ph), y, sc, rot + t * 35);
  }
  return s;
}

// ---------- static backgrounds, built once ----------
const BG = {
  1: B.outdoor('hot', 1500) + B.street(1500) + P.thermometer(150, 1640, 1),
  2: B.outdoor('snow', 1000) + P.snowGround(1000) +
    P.car(190, 1330, 0.85, '#3FB27F', -6) + P.car(540, 1290, 0.8, C.SUN, 4, true) + P.car(880, 1330, 0.85, C.RED, 8, true) +
    [170, 450, 700, 950].map((x) => shadow(x, 1762, 95)).join(''),
  3: B.outdoor('snow', 1500) + P.snowGround(1500) + shadow(540, 1502, 200),
  4: B.room('#F6E7D2', 1500) + P.snowWindow(870, 540, 0.8),
  5: B.outdoor('snow', 1000, [180]) + P.snowGround(1000) + P.kiosk(820, 1040, 1),
  6: B.outdoor('snow', 1380, [130, 600]) + P.snowGround(1380) + shadow(380, 1562, 150) + shadow(820, 1602, 150),
  7: B.sky('snow') + at(50, 1110, 0.6, B.palm(0, 0, 'snow')) + B.dunes(1180) + shadow(170, 1852, 120),
  8: B.room('#E6EEF3', 1733, true) + shadow(540, 1735, 190) + P.airCon(540, 330, 1),
  9: B.outdoor('melt', 1660) + B.street(1660, 'melt'),
  10: B.outdoor('night', 1500, []) + P.snowGround(1500).replace(C.SNOW, '#C9D5EE') + shadow(520, 1888, 240),
};

// ---------- scenes ----------
const SCENES = {
  // Hot street. Stiko fans himself until a snowflake lands on his nose.
  1: (t, d) => {
    const hit = Math.max(2.6, d - 1.9), fanning = t < hit;
    const k = 1 + 0.06 * seg(t, 0, hit) + 0.08 * E.out(seg(t, hit, hit + 0.25));
    const q = (k - 1) / 0.14;
    const f = Math.sin(2 * Math.PI * 3 * t);
    const R = fanning ? { s: [50, 114], c: [118 + f * 6, 112], h: [124 + f * 10, 4 + f * 30], back: true } : POSES.fan.R;
    let me = stiko({ pose: 'fan', face: fanning ? 'hot' : 'crossEyed', arms: { R } });
    if (fanning) me += drop(80, -4 + ((t * 50) % 50)) + drop(-76, 14 + ((t * 40 + 20) % 50), 0.8) + fade(0.5 + 0.5 * f, line('M150 -40 Q166 -10 150 22 M170 -56 Q192 -10 170 36', 5));
    else me += drop(80, -4) + drop(-76, 14, 0.8) + P.flake(0, 38, 0.5, 12);
    let falling = '';
    if (t > hit - 1.6 && fanning) { const p = seg(t, hit - 1.6, hit); falling = P.flake(lerp(700, 600, p) + wave(t, 0.8, 22), lerp(-60, 878, p), 1.55, t * 60); }
    return cam(k, 540 + 60 * q, 960 - 60 * q,
      BG[1] + at(880, 260, 1 + wave(t, 0.6, 0.03), P.sun(0, 0, 100)) +
      fade(0.6 + wave(t, 1.5, 0.4), P.heatWaves(340, 1840 - ((t * 30) % 20), 1.2) + P.heatWaves(860, 1840 - ((t * 30 + 10) % 20), 1.2)) +
      shadow(600, 1884, 260) + at(600, 760, 3.1, me) + falling);
  },

  // Neighbours film the snow; at the end the camera dives into a phone.
  2: (t, d) => {
    const p = E.in(seg(t, d - 1, d));
    return cam(1 + 2.4 * p, lerp(540, 802, p), lerp(960, 1402, p),
      BG[2] +
      g(`translate(170 ${1470.4 + bounce(t, 2.2, 10)}) scale(-0.8 0.8)`, person('shemagh', 'laughing', 'film')) +
      stikoOn(450, 1760, 0.8, { pose: 'down', face: 'worried', headRot: wave(t, 0.35, 8) }) +
      personOn(700, 1760 + wave(t, 1.1, 5), 0.8, 'shorts', 'surprised', 'film') +
      personOn(950 + wave(t, 13, 2.5), 1760, 0.8, 'abaya', 'chatter') +
      snow(t, 24, 2));
  },

  // The phone buzzes and notifications burst out like a fountain.
  3: (t) => {
    const hop = -36 * Math.sin(Math.PI * seg(t, 0.25, 0.65));
    const jx = t > 0.3 ? wave(t, 25, 3) : 0;
    const bubbles = [[320, 500, 0.95, -14, '#3FB27F', 'flake'], [770, 470, 0.95, 12, C.ORANGE, 'heart'], [540, 330, 1.05, -3, '#5BB8FF', 'play'],
      [250, 280, 0.85, -22, C.RED, 'heart'], [850, 250, 0.85, 18, '#7B4AE2', 'flake'], [420, 130, 0.8, -8, C.SUN, 'heart'],
      [700, 110, 0.8, 10, '#3FB27F', 'play'], [160, 760, 0.75, -30, '#5BB8FF', 'flake'], [930, 720, 0.75, 28, C.RED, 'heart']];
    let out = '';
    bubbles.forEach(([x, y, s, rot, col, icon], i) => {
      const p = seg(t, 0.6 + i * 0.42, 1.15 + i * 0.42);
      if (p <= 0) return;
      const e = E.out(p);
      out += P.bubble(lerp(540, x, e), lerp(1097 + hop, y, e) - 140 * Math.sin(Math.PI * p) + wave(t, 0.6, 6, i * 0.13), lerp(0.2, s, E.back(p)), rot * e, col, icon);
    });
    return BG[3] + snow(t, 18, 3) +
      (t > 0.3 ? line('M330 1000 Q260 820 300 560 M750 1000 Q820 820 780 560', 6, '#fff') : '') +
      stikoOn(540, 1500 + hop, 1.9, { pose: 'hold', face: 'surprised', held: P.phone(jx, 150, 0.9) }) + out;
  },

  // Summer clothes fly out of the wardrobe, then POOF: Stiko wears them all.
  4: (t, d) => {
    const pop = Math.max(4.6, 0.58 * d);
    const items = [
      (x, y, r) => P.shorts(x, y, 0.8, r, '#5BB8FF'), (x, y, r) => P.tshirt(x, y, 0.8, r, C.SUN), (x, y, r) => P.flipflop(x, y, 0.7, r),
      (x, y, r) => P.tshirt(x, y, 0.75, r, '#3FB27F'), (x, y, r) => P.flipflop(x, y, 0.7, r), (x, y, r) => P.shorts(x, y, 0.75, r, C.RED),
      (x, y, r) => P.shorts(x, y, 0.8, r), (x, y, r) => P.tshirt(x, y, 0.7, r, C.RED)];
    const land = [[300, 1640], [470, 1700], [600, 1610], [390, 1770], [180, 1720], [560, 1800], [250, 1840], [700, 1730]];
    let clothes = '';
    items.forEach((draw, i) => {
      const p = seg(t, 0.5 + i * 0.5, 1.4 + i * 0.5);
      if (p <= 0) return;
      const [lx, ly] = land[i];
      const x = lerp(250, lx, p), y = lerp(1150, ly, p) - 700 * 4 * p * (1 - p);
      clothes += draw(x, y, (i % 2 ? -1 : 1) * (20 + 520 * p));
    });
    const shake = t > 0.3 && t < pop - 1 ? wave(t, 9, 1.2) : 0;
    let me;
    if (t < pop) me = stikoOn(720, 1500, 1.5, { pose: 'down', face: 'worried', headRot: wave(t, 0.5, 6) });
    else {
      const sc = lerp(0.82, 1, E.back(seg(t, pop, pop + 0.45)));
      me = scaleAt(720, 1500, sc, sc, stikoOn(720, 1500 + bounce(t - pop, 1.2, 10), 1.5, { pose: 'armsUp', face: 'proud', puffy: true }));
    }
    let poof = '';
    const pp = seg(t, pop - 0.3, pop + 0.1), pf = 1 - seg(t, pop + 0.1, pop + 0.6);
    if (pp > 0 && pf > 0) {
      const s = E.out(pp);
      poof = fade(pf, [[0, 0, 150], [-140, -80, 110], [140, -60, 120], [-110, 120, 100], [120, 130, 110], [0, -180, 100]]
        .map(([x, y, r]) => `<circle cx="${720 + x * s}" cy="${1150 + y * s}" r="${r * s}" fill="#fff" stroke="${C.INK}" stroke-width="7"/>`).join(''));
    }
    return BG[4] + rotAt(shake, 250, 1500, P.wardrobe(250, 1500, 0.95)) + shadow(720, 1502, 230) + me + clothes + poof;
  },

  // Everyone shivers in the karak queue; the camera moves from the kiosk to Stiko.
  5: (t) => {
    const p = E.inOut(seg(t, 0.8, 7));
    const j = (i) => wave(t, 13, 2.2, i * 0.21);
    const sag = 10 * E.out(seg(t, 6.5, 7));
    return cam(lerp(1.5, 1, p), lerp(690, 540, p), lerp(1090, 960, p),
      BG[5] +
      personOn(720 + j(0), 1190, 0.6, 'shemagh', 'chatter') + personOn(600 + j(1), 1310, 0.66, 'abaya', 'worried') +
      personOn(470 + j(2), 1430, 0.72, 'shorts', 'chatter') + personOn(330 + j(3), 1570, 0.8, 'ghutra', 'deadpan') +
      personOn(170 + j(4), 1640, 0.52, 'kid', 'worried') +
      (blinkOn(t) ? shiverMark(100, 1170, 0.9) + shiverMark(560, 980, 0.8) : '') +
      shadow(860, 1862, 170) + stikoOn(860 + j(5) * 0.6, 1860 + sag, 1.25, { pose: 'down', face: t < 6.5 ? 'worried' : 'sad' }) +
      snow(t, 22, 5));
  },

  // Kids jump around the first Gulf snowman; Stiko salutes it.
  6: (t, d) => {
    const s = E.inOut(seg(t, 4.3, 4.8));
    const k = 1 + 0.06 * E.inOut(seg(t, 0, d));
    return cam(k, 540, 960,
      BG[6] + rotAt(wave(t, 0.7, 1.5), 380, 1560, P.snowman(380, 1560, 1.25)) +
      stikoOn(820, 1600, 1.35, { face: s > 0.5 ? 'proud' : 'confident', arms: lerpPose('down', 'salute', s) }) +
      personOn(150, 1800 + bounce(t, 1.7, 50), 0.56, 'kid', 'laughing', 'cheer') +
      personOn(600, 1850 + bounce(t, 1.7, 44, 0.5), 0.5, 'shorts', 'laughing', 'cheer') +
      snow(t, 20, 9));
  },

  // The camel slides across the snowy dunes, stops, and looks at us.
  7: (t) => {
    const m = E.out(seg(t, 0, 6));
    const x = lerp(300, 575, m);
    const rot = wave(t, 2.6, 4) * (1 - seg(t, 5, 6.5));
    let spray = '';
    if (t < 6) for (let i = 0; i < 6; i++) {
      const a = ((t * 3 + i / 6) % 1);
      spray += `<circle cx="${x + 360 + a * 120 + i * 8}" cy="${1320 - 140 * a + 160 * a * a}" r="${7 - a * 4}" fill="#fff" stroke="${C.INK}" stroke-width="3" opacity="${1 - a}"/>`;
    }
    let q = '';
    const qp = seg(t, 6.4, 6.8);
    if (qp > 0) q = at(940, 400, E.back(qp), `<circle r="46" fill="#fff" stroke="${C.INK}" stroke-width="7"/><text y="22" text-anchor="middle" font-family="Cairo" font-weight="900" font-size="66" fill="${C.INK}">?</text>`);
    const cx = clamp(540 + (x - 450) * 0.25, 520, 560);
    return cam(1.04, cx, 960,
      BG[7] + rotAt(rot, x, 1330, camel(x, 1330, 1.15)) + spray + q +
      rotAt(wave(t, 2.5, 2), 170, 1850, stikoOn(170, 1850 + bounce(t, 2.5, 8), 1.05, { pose: 'laugh', face: 'laughing' })) +
      snow(t, 20, 11));
  },

  // Under a blanket while the air conditioner blows snow. Zoom on "عادة!".
  8: (t, d) => {
    const z = d - 1.15;
    const p = E.out(seg(t, z, z + 0.25));
    const blink = (t > 2.4 && t < 2.55) || (t > 4.4 && t < 4.52);
    let flakes = '';
    const r = rng(17);
    for (let i = 0; i < 10; i++) {
      const x0 = 380 + r() * 320, ph = r(), a = ((t * 0.45 + ph) % 1);
      flakes += fade(1 - a, P.flake(x0 + (x0 - 540) * a * 0.8, 430 + a * 650, 0.45 + 0.2 * r(), t * 50));
    }
    return cam(lerp(1, 1.9, p), 540, lerp(960, 900, p),
      BG[8] + flakes +
      at(540 + wave(t, 14, 3), 900, 2.3, legs() + P.blanket() + head(blink ? 'blink' : 'deadpan')) +
      (blinkOn(t) ? shiverMark(160, 1180, 1.6) + shiverMark(920, 1180, 1.6) : ''));
  },

  // The sun returns, the snowman melts into a puddle; Stiko picks up the ghutra.
  9: (t, d) => {
    const sp = E.out(seg(t, 0, 2));
    const m = E.inOut(seg(t, 0.09 * d, 0.46 * d));
    const pick = 0.5 * d;
    let snowman = '';
    if (t < 0.47 * d) snowman = fade(1 - seg(t, 0.41 * d, 0.46 * d), scaleAt(290, 1705, 1 + 0.4 * m, 1 - 0.95 * m, P.snowman(290, 1705, 1.1)));
    let drips = '';
    if (m > 0 && m < 1) for (let i = 0; i < 4; i++) { const a = (t * 1.3 + i / 4) % 1; drips += drop(220 + i * 45, 1500 + a * 180 - (1 - m) * 200, 0.9); }
    const dip = 16 * Math.sin(Math.PI * seg(t, pick - 0.3, pick + 0.3));
    const me = t < pick
      ? stikoOn(720, 1710 + dip, 1.9, { pose: 'down', face: 'sad' })
      : stikoOn(720, 1710 + dip, 1.9, { pose: 'holdLow', face: 'sad', held: P.heldGhutra() });
    const tear = t > pick ? at(720, 1710 - 362 * 1.9, 1.9, fade(1 - ((t * 0.8) % 1), drop(-38, 44 + ((t * 0.8) % 1) * 60, 0.9))) : '';
    let flash = '';
    if (t < 0.35) flash = `<rect width="1080" height="1920" fill="#FFF3C4" opacity="${1 - t / 0.35}"/>`;
    return BG[9] + P.sun(540, lerp(420, 300, sp), lerp(110, 150, sp)) +
      fade(0.6 + wave(t, 1.5, 0.4), P.heatWaves(120, 1640 - ((t * 30) % 20), 1) + P.heatWaves(990, 1640 - ((t * 30 + 10) % 20), 1)) +
      P.puddle(290, 1705, lerp(0.25, 1.05, m)) + snowman + drips + shadow(720, 1712, 210) + me +
      at(720, 1710 - 362 * 1.9 + dip, 1.9, drop(84, -10) + drop(-80, 6, 0.8)) + tear + flash;
  },

  // Night. Stiko points at the viewer, winks and tugs his cap.
  10: (t, d) => {
    const pt = E.inOut(seg(t, 0.8, 1.3));
    const capIn = E.inOut(seg(t, d - 2.2, d - 1.8)), capOut = E.inOut(seg(t, d - 1.3, d - 0.9)), cp = capIn * (1 - capOut);
    const arms = lerpPose('down', 'point', pt);
    if (cp > 0) arms.R = { ...arms.R, s: [50, 114], c: [lerp(100, 150, cp), lerp(136, 30, cp)], h: [lerp(132, 96, cp), lerp(96, -78, cp)], kind: cp > 0.5 ? 'open' : 'point' };
    const face = t > d - 3.8 && t < d - 2 ? 'wink' : (t > 3 && t < 3.12) || (t > d - 0.8 && t < d - 0.68) ? 'blink' : 'confident';
    const stars = [[150, 330], [420, 260], [700, 420], [980, 330], [300, 520]].map(([x, y], i) => {
      const o = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.7 + i * 1.3));
      return `<path d="M${x} ${y - 16} L${x + 4} ${y - 4} L${x + 16} ${y} L${x + 4} ${y + 4} L${x} ${y + 16} L${x - 4} ${y + 4} L${x - 16} ${y} L${x - 4} ${y - 4} Z" fill="#FFF6C9" opacity="${o}"/>`;
    }).join('');
    const k = 1 + 0.07 * E.inOut(seg(t, 0, d));
    return cam(k, 540 - 15 * (k - 1) / 0.07, 960,
      BG[10] + stars + snow(t, 16, 13) +
      at(520, 800, 3.0, stiko({ pose: 'down', face, arms, capRot: -8 * cp, headRot: 3 * cp })));
  },
};

module.exports = { SCENES, E, seg, clamp, lerp };
