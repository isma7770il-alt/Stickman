// The ten scenes laid out for the horizontal version (1920x1080). Same story, timing and
// characters as video-scenes.js; positions and sizes are re-composed for a wide frame.
const { C, line, g, stiko, drop, head, legs, POSES, lerpPose } = require('./lib');
const P = require('./props');
const B = require('./bg');
const { person } = require('./people');
const { camel } = require('./camel');
const K = require('./anim-kit');
const { clamp, seg, lerp, E, wave, bounce, at, scaleAt, rotAt, fade, stikoOn, personOn, shadow, shiverMark, blinkOn, cam, rng, snow } = K;

const W = 1920, H = 1080;
B.setSize(W, H, 0.62);
K.setFrame(W, H);
const ground = (y, color) => { const s = g(`scale(${W / 1080} 1)`, P.snowGround(y)); return color ? s.replace(C.SNOW, color) : s; };

const BG = {
  1: B.outdoor('hot', 760, [300, 1640]) + B.street(760) + P.thermometer(1480, 1010, 0.75),
  2: B.outdoor('snow', 560, [150, 1770]) + ground(560) +
    P.car(360, 740, 0.7, '#3FB27F', -6) + P.car(960, 700, 0.66, C.SUN, 4, true) + P.car(1560, 740, 0.7, C.RED, 8, true) +
    [360, 760, 1160, 1560].map((x) => shadow(x, 1042, 105)).join(''),
  3: B.outdoor('snow', 880, [330, 1590]) + ground(880) + shadow(960, 1042, 170),
  4: B.room('#F6E7D2', 800) + P.snowWindow(1560, 300, 0.65),
  5: B.outdoor('snow', 560, [240]) + ground(560) + P.kiosk(1640, 640, 0.72),
  6: B.outdoor('snow', 700, [200, 1720]) + ground(700) + shadow(760, 962, 120) + shadow(1180, 992, 120),
  7: B.sky('snow') + at(110, 700, 0.6, B.palm(0, 0, 'snow')) + B.dunes(780) + shadow(1650, 1042, 115),
  8: B.room('#E6EEF3', 880, true) + shadow(960, 882, 170) + P.airCon(960, 150, 0.75),
  9: B.outdoor('melt', 865, [160, 1720]) + B.street(865, 'melt'),
  10: B.outdoor('night', 820, []) + ground(820, '#C9D5EE') + shadow(960, 1072, 200),
};

const SCENES = {
  1: (t, d) => {
    const hit = Math.max(2.6, d - 1.1), fanning = t < hit;
    const k = 1 + 0.06 * seg(t, 0, hit) + 0.08 * E.out(seg(t, hit, hit + 0.25)), q = (k - 1) / 0.14;
    const f = Math.sin(2 * Math.PI * 3 * t);
    const R = fanning ? { s: [50, 114], c: [118 + f * 6, 112], h: [124 + f * 10, 4 + f * 30], back: true } : POSES.fan.R;
    let me = stiko({ pose: 'fan', face: fanning ? 'hot' : 'crossEyed', arms: { R } });
    if (fanning) me += drop(80, -4 + ((t * 50) % 50)) + drop(-76, 14 + ((t * 40 + 20) % 50), 0.8) + fade(0.5 + 0.5 * f, line('M150 -40 Q166 -10 150 22 M170 -56 Q192 -10 170 36', 5));
    else me += drop(80, -4) + drop(-76, 14, 0.8) + P.flake(0, 38, 0.5, 12);
    let falling = '';
    if (t > hit - 1.6 && fanning) { const p = seg(t, hit - 1.6, hit); falling = P.flake(lerp(900, 760, p) + wave(t, 0.8, 22), lerp(-60, 496, p), 0.875, t * 60); }
    return cam(k, 960 - 100 * q, 540 - 40 * q,
      BG[1] + at(1650, 190, 1 + wave(t, 0.6, 0.03), P.sun(0, 0, 95)) +
      fade(0.6 + wave(t, 1.5, 0.4), P.heatWaves(400, 1050 - ((t * 30) % 20), 1) + P.heatWaves(1250, 1050 - ((t * 30 + 10) % 20), 1)) +
      shadow(760, 1066, 200) + at(760, 430, 1.75, me) + falling);
  },

  2: (t, d) => {
    const p = E.in(seg(t, d - 1, d));
    return cam(1 + 2.4 * p, lerp(960, 1282, p), lerp(540, 614, p),
      BG[2] +
      g(`translate(360 ${696.1 + bounce(t, 2.2, 10)}) scale(-0.95 0.95)`, person('shemagh', 'laughing', 'film')) +
      stikoOn(760, 1040, 0.95, { pose: 'down', face: 'worried', headRot: wave(t, 0.35, 8) }) +
      personOn(1160, 1040 + wave(t, 1.1, 5), 0.95, 'shorts', 'surprised', 'film') +
      personOn(1560 + wave(t, 13, 2.5), 1040, 0.95, 'abaya', 'chatter') +
      snow(t, 30, 2));
  },

  3: (t) => {
    const hop = -30 * Math.sin(Math.PI * seg(t, 0.25, 0.65));
    const jx = t > 0.3 ? wave(t, 25, 3) : 0;
    const bubbles = [[560, 380, 0.9, -14, '#3FB27F', 'flake'], [1360, 360, 0.9, 12, C.ORANGE, 'heart'], [960, 150, 1, -3, '#5BB8FF', 'play'],
      [400, 170, 0.85, -22, C.RED, 'heart'], [1520, 170, 0.85, 18, '#7B4AE2', 'flake'], [700, 90, 0.8, -8, C.SUN, 'heart'],
      [1220, 80, 0.8, 10, '#3FB27F', 'play'], [230, 450, 0.75, -30, '#5BB8FF', 'flake'], [1700, 470, 0.75, 28, C.RED, 'heart']];
    let out = '';
    bubbles.forEach(([x, y, s, rot, col, icon], i) => {
      const p = seg(t, 0.6 + i * 0.42, 1.15 + i * 0.42);
      if (p <= 0) return;
      const e = E.out(p);
      out += P.bubble(lerp(960, x, e), lerp(732 + hop, y, e) - 140 * Math.sin(Math.PI * p) + wave(t, 0.6, 6, i * 0.13), lerp(0.2, s, E.back(p)), rot * e, col, icon);
    });
    return BG[3] + snow(t, 24, 3) +
      (t > 0.3 ? line('M790 760 Q730 600 770 400 M1130 760 Q1190 600 1150 400', 6, '#fff') : '') +
      stikoOn(960, 1040 + hop, 1.45, { pose: 'hold', face: 'surprised', held: P.phone(jx, 150, 0.9) }) + out;
  },

  4: (t, d) => {
    const pop = Math.max(4.6, 0.72 * d);
    const items = [
      (x, y, r) => P.shorts(x, y, 0.65, r, '#5BB8FF'), (x, y, r) => P.tshirt(x, y, 0.65, r, C.SUN), (x, y, r) => P.flipflop(x, y, 0.58, r),
      (x, y, r) => P.tshirt(x, y, 0.62, r, '#3FB27F'), (x, y, r) => P.flipflop(x, y, 0.58, r), (x, y, r) => P.shorts(x, y, 0.62, r, C.RED),
      (x, y, r) => P.shorts(x, y, 0.65, r), (x, y, r) => P.tshirt(x, y, 0.58, r, C.RED)];
    // Landing spots stay clear of the caption strip at the bottom middle.
    const land = [[690, 860], [850, 900], [1000, 855], [420, 960], [250, 900], [1500, 930], [180, 1030], [1700, 1010]];
    let clothes = '';
    // Just before the poof, every piece flies onto Stiko and vanishes into the cloud.
    const onto = E.in(seg(t, pop - 0.35, pop));
    items.forEach((draw, i) => {
      const p = seg(t, 0.5 + i * 0.5, 1.4 + i * 0.5);
      if (p <= 0 || t >= pop) return;
      const [lx, ly] = land[i];
      const x = lerp(520, lx, p), y = lerp(600, ly, p) - 520 * 4 * p * (1 - p);
      clothes += draw(lerp(x, 1120, onto), lerp(y, 560, onto), (i % 2 ? -1 : 1) * (20 + 520 * p));
    });
    const shake = t > 0.3 && t < pop - 1 ? wave(t, 9, 1.2) : 0;
    let me;
    if (t < pop) me = stikoOn(1120, 800, 1.2, { pose: 'down', face: 'worried', headRot: wave(t, 0.5, 6) });
    else {
      const sc = lerp(0.82, 1, E.back(seg(t, pop, pop + 0.45)));
      me = scaleAt(1120, 800, sc, sc, stikoOn(1120, 800 + bounce(t - pop, 1.2, 8), 1.2, { pose: 'armsUp', face: 'proud', puffy: true }));
    }
    let poof = '';
    const pp = seg(t, pop - 0.3, pop + 0.1), pf = 1 - seg(t, pop + 0.1, pop + 0.6);
    if (pp > 0 && pf > 0) {
      const s = E.out(pp) * 0.8;
      poof = fade(pf, [[0, 0, 150], [-140, -80, 110], [140, -60, 120], [-110, 120, 100], [120, 130, 110], [0, -180, 100]]
        .map(([x, y, r]) => `<circle cx="${1120 + x * s}" cy="${520 + y * s}" r="${r * s}" fill="#fff" stroke="${C.INK}" stroke-width="7"/>`).join(''));
    }
    return BG[4] + rotAt(shake, 520, 800, P.wardrobe(520, 800, 0.78)) + shadow(1120, 802, 185) + me + clothes + poof;
  },

  5: (t) => {
    const p = E.inOut(seg(t, 0.8, 7));
    const j = (i) => wave(t, 13, 2.2, i * 0.21);
    const sag = 8 * E.out(seg(t, 6.5, 7));
    return cam(lerp(1.45, 1, p), lerp(1250, 960, p), lerp(600, 540, p),
      BG[5] +
      personOn(1470 + j(0), 700, 0.5, 'shemagh', 'chatter') + personOn(1290 + j(1), 760, 0.55, 'abaya', 'worried') +
      personOn(1100 + j(2), 830, 0.6, 'shorts', 'chatter') + personOn(890 + j(3), 905, 0.66, 'ghutra', 'deadpan') +
      personOn(730 + j(4), 950, 0.43, 'kid', 'worried') +
      (blinkOn(t) ? shiverMark(600, 640, 0.8) + shiverMark(1780, 760, 0.8) : '') +
      shadow(420, 1052, 140) + stikoOn(420 + j(5) * 0.6, 1050 + sag, 1.05, { pose: 'down', face: t < 6.5 ? 'worried' : 'sad' }) +
      snow(t, 30, 5));
  },

  6: (t, d) => {
    const s = E.inOut(seg(t, 4.3, 4.8));
    const k = 1 + 0.06 * E.inOut(seg(t, 0, d));
    return cam(k, 960, 540,
      BG[6] + rotAt(wave(t, 0.7, 1.5), 760, 960, P.snowman(760, 960, 0.95)) +
      stikoOn(1180, 990, 1.05, { face: s > 0.5 ? 'proud' : 'confident', arms: lerpPose('down', 'salute', s) }) +
      personOn(420, 1040 + bounce(t, 1.7, 40), 0.45, 'kid', 'laughing', 'cheer') +
      personOn(1520, 1050 + bounce(t, 1.7, 36, 0.5), 0.42, 'shorts', 'laughing', 'cheer') +
      snow(t, 28, 9));
  },

  7: (t) => {
    const m = E.out(seg(t, 0, 6));
    const x = lerp(420, 1100, m);
    const rot = wave(t, 2.6, 4) * (1 - seg(t, 5, 6.5));
    let spray = '';
    if (t < 6) for (let i = 0; i < 6; i++) {
      const a = ((t * 3 + i / 6) % 1);
      spray += `<circle cx="${x + 300 + a * 110 + i * 7}" cy="${892 - 120 * a + 140 * a * a}" r="${6 - a * 3.5}" fill="#fff" stroke="${C.INK}" stroke-width="3" opacity="${1 - a}"/>`;
    }
    let q = '';
    const qp = seg(t, 6.75, 7.15);
    if (qp > 0) q = at(1560, 200, E.back(qp), `<circle r="46" fill="#fff" stroke="${C.INK}" stroke-width="7"/><text y="22" text-anchor="middle" font-family="Cairo" font-weight="900" font-size="66" fill="${C.INK}">?</text>`);
    return cam(1.04, clamp(960 + (x - 760) * 0.1, 930, 990), 540,
      BG[7] + rotAt(rot, x, 900, camel(x, 900, 0.95)) + spray + q +
      rotAt(wave(t, 2.5, 2), 1650, 1040, stikoOn(1650, 1040 + bounce(t, 2.5, 8), 1.05, { pose: 'laugh', face: 'laughing' })) +
      snow(t, 28, 11));
  },

  8: (t, d) => {
    const z = d - 1.15;
    const p = E.out(seg(t, z, z + 0.25));
    const blink = (t > 2.4 && t < 2.55) || (t > 4.4 && t < 4.52);
    let flakes = '';
    const r = rng(17);
    for (let i = 0; i < 10; i++) {
      const x0 = 820 + r() * 280, ph = r(), a = ((t * 0.45 + ph) % 1);
      flakes += fade(1 - a, P.flake(x0 + (x0 - 960) * a * 0.8, 250 + a * 560, 0.38 + 0.16 * r(), t * 50));
    }
    return cam(lerp(1, 1.9, p), 960, lerp(540, 409, p),
      BG[8] + flakes +
      at(960 + wave(t, 14, 3), 409.4, 1.3, legs() + P.blanket() + head(blink ? 'blink' : 'deadpan')) +
      (blinkOn(t) ? shiverMark(640, 600, 1.1) + shiverMark(1280, 600, 1.1) : ''));
  },

  9: (t, d) => {
    const sp = E.out(seg(t, 0, 2));
    const m = E.inOut(seg(t, 0.22 * d, 0.5 * d));
    const pick = 0.66 * d;
    // Feet stand on the sidewalk, above the caption strip; the snowman melts on the left.
    const GY = 930, SX = 340, MX = 1280;
    let snowman = '';
    if (t < 0.53 * d) snowman = fade(1 - seg(t, 0.47 * d, 0.52 * d), scaleAt(SX, GY, 1 + 0.4 * m, 1 - 0.95 * m, P.snowman(SX, GY, 0.85)));
    let drips = '';
    if (m > 0 && m < 1) for (let i = 0; i < 4; i++) { const a = (t * 1.3 + i / 4) % 1; drips += drop(SX - 60 + i * 40, GY - 165 + a * 150 - (1 - m) * 160, 0.8); }
    const dip = 12 * Math.sin(Math.PI * seg(t, pick - 0.3, pick + 0.3));
    const top = GY - 362 * 1.35 + dip;
    const me = t < pick
      ? stikoOn(MX, GY + dip, 1.35, { pose: 'down', face: 'sad' })
      : stikoOn(MX, GY + dip, 1.35, { pose: 'holdLow', face: 'sad', held: P.heldGhutra() });
    const tear = t > pick ? at(MX, top, 1.35, fade(1 - ((t * 0.8) % 1), drop(-38, 44 + ((t * 0.8) % 1) * 60, 0.9))) : '';
    const flash = t < 0.35 ? `<rect width="${W}" height="${H}" fill="#FFF3C4" opacity="${1 - t / 0.35}"/>` : '';
    return BG[9] + P.sun(850, lerp(330, 170, sp), lerp(80, 110, sp)) +
      fade(0.6 + wave(t, 1.5, 0.4), P.heatWaves(760, GY - 85 - ((t * 30) % 20), 0.9) + P.heatWaves(1720, GY - 85 - ((t * 30 + 10) % 20), 0.9)) +
      P.puddle(SX, GY, lerp(0.2, 0.9, m)) + snowman + drips + shadow(MX, GY + 2, 160) + me +
      at(MX, top, 1.35, drop(84, -10) + drop(-80, 6, 0.8)) + tear + flash;
  },

  10: (t, d) => {
    const pt = E.inOut(seg(t, 0.8, 1.3));
    const capIn = E.inOut(seg(t, d - 2.2, d - 1.8)), capOut = E.inOut(seg(t, d - 1.3, d - 0.9)), cp = capIn * (1 - capOut);
    const arms = lerpPose('down', 'point', pt);
    if (cp > 0) arms.R = { ...arms.R, s: [50, 114], c: [lerp(100, 150, cp), lerp(136, 30, cp)], h: [lerp(132, 96, cp), lerp(96, -78, cp)], kind: cp > 0.5 ? 'open' : 'point' };
    const face = t > d - 3.8 && t < d - 2 ? 'wink' : (t > 3 && t < 3.12) || (t > d - 0.8 && t < d - 0.68) ? 'blink' : 'confident';
    const stars = [[200, 160], [520, 300], [1400, 140], [1680, 420], [300, 520], [1150, 90]].map(([x, y], i) => {
      const o = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.7 + i * 1.3));
      return `<path d="M${x} ${y - 16} L${x + 4} ${y - 4} L${x + 16} ${y} L${x + 4} ${y + 4} L${x} ${y + 16} L${x - 4} ${y + 4} L${x - 16} ${y} L${x - 4} ${y - 4} Z" fill="#FFF6C9" opacity="${o}"/>`;
    }).join('');
    const k = 1 + 0.07 * E.inOut(seg(t, 0, d));
    return cam(k, 960 - 25 * (k - 1) / 0.07, 540,
      BG[10] + stars + snow(t, 22, 13) +
      at(960, 430, 1.75, stiko({ pose: 'down', face, arms, capRot: -8 * cp, headRot: 3 * cp })));
  },
};

module.exports = { SCENES, W, H };
