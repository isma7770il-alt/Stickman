// The ten scenes of "what if it snowed in the Gulf in midsummer", 1080x1920 each.
// Scenes 1-9 happen at midday, scene 10 at night.
const { C, line, g, stiko, drop, head, legs } = require('./lib');
const P = require('./props');
const B = require('./bg');
const { person } = require('./people');
const { camel } = require('./camel');
const W = 1080, H = 1920;
const at = (x, y, s, body) => g(`translate(${x} ${y}) scale(${s})`, body);
// Place Stiko so his feet stand on groundY.
const stikoOn = (x, groundY, s, o) => at(x, groundY - 362 * s, s, stiko(o));
// Place a townsperson (same units as Stiko) with feet on groundY.
const personOn = (x, groundY, s, type, face, pose) => at(x, groundY - 362 * s, s, person(type, face, pose));
const shadow = (x, y, rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.14}" fill="#000" fill-opacity="0.14"/>`;
const shiver = (x, y, s = 1, color = C.INK) => at(x, y, s, line('M-20 0 L-8 14 L-20 28 L-8 42 M20 0 L8 14 L20 28 L8 42', 6, color));
const nightSnow = (y) => P.snowGround(y).replace(C.SNOW, '#C9D5EE');
const FLAKES_TOP = [[120, 180, 1.2, 10], [330, 90, 0.9, 30], [560, 210, 1.1, 0], [780, 120, 1, 20], [980, 250, 1.3, 40], [220, 420, 0.8, 15], [880, 470, 0.9, 5], [470, 520, 0.7, 25]];

const SCENES = {
  // Hot midday street: Stiko melting in the heat.
  1: () => B.outdoor('hot', 1500) + B.street(1500) +
    P.sun(880, 260, 100) + P.thermometer(150, 1640, 1) + P.heatWaves(340, 1840, 1.2) + P.heatWaves(860, 1840, 1.2) +
    shadow(600, 1884, 260) +
    at(600, 760, 3.1, stiko({ pose: 'fan', face: 'crossEyed' }) + drop(80, -4) + drop(-76, 14, 0.8) +
      P.flake(0, 38, 0.5, 12) + line('M150 -40 Q166 -10 150 22 M170 -56 Q192 -10 170 36', 5)),

  // Snow covers the cars; Stiko and the neighbours stand in one row, all the same size.
  2: () => B.outdoor('snow', 1000) + P.snowGround(1000) + P.SHMAGH +
    P.car(190, 1330, 0.85, '#3FB27F', -6) + P.car(540, 1290, 0.8, C.SUN, 4, true) + P.car(880, 1330, 0.85, C.RED, 8, true) +
    [170, 450, 700, 950].map((x) => shadow(x, 1762, 95)).join('') +
    g(`translate(170 ${1760 - 362 * 0.8}) scale(-0.8 0.8)`, person('shemagh', 'laughing', 'film')) +
    stikoOn(450, 1760, 0.8, { pose: 'down', face: 'worried' }) +
    personOn(700, 1760, 0.8, 'shorts', 'surprised', 'film') +
    personOn(950, 1760, 0.8, 'abaya', 'chatter') +
    P.snowfall(FLAKES_TOP) + P.snowfall([[640, 620, 0.8, 10], [420, 760, 0.7, 30], [960, 700, 0.9, 0]]),

  // The phone explodes with notifications.
  3: () => B.outdoor('snow', 1500) + P.snowGround(1500) + shadow(540, 1502, 200) +
    line('M330 1000 Q260 820 300 560 M750 1000 Q820 820 780 560', 6, '#fff') +
    stikoOn(540, 1500, 1.9, { pose: 'hold', face: 'surprised', held: P.phone(0, 150, 0.9) }) +
    P.bubble(320, 500, 0.95, -14, '#3FB27F', 'flake') + P.bubble(770, 470, 0.95, 12, C.ORANGE, 'heart') +
    P.bubble(540, 330, 1.05, -3, '#5BB8FF', 'play') + P.bubble(250, 280, 0.85, -22, C.RED, 'heart') +
    P.bubble(850, 250, 0.85, 18, '#7B4AE2', 'flake') + P.bubble(420, 130, 0.8, -8, C.SUN, 'heart') +
    P.bubble(700, 110, 0.8, 10, '#3FB27F', 'play') + P.bubble(160, 760, 0.75, -30, '#5BB8FF', 'flake') +
    P.bubble(930, 720, 0.75, 28, C.RED, 'heart'),

  // Bedroom: only summer clothes in the wardrobe.
  4: () => B.room('#F6E7D2', 1500) + P.snowWindow(870, 540, 0.8) + P.wardrobe(250, 1500, 0.95) +
    P.shorts(170, 760, 0.9, -20) + P.tshirt(420, 650, 0.9, 15, C.SUN) + P.flipflop(600, 780, 0.8, 40) +
    P.tshirt(150, 500, 0.7, -30, '#3FB27F') + P.flipflop(330, 440, 0.7, -25) + P.shorts(560, 470, 0.7, 25, C.RED) +
    shadow(720, 1502, 230) + stikoOn(720, 1500, 1.5, { pose: 'armsUp', face: 'proud', puffy: true }) +
    P.shorts(470, 1478, 0.6, 8, '#5BB8FF') + P.flipflop(980, 1470, 0.6, 70),

  // A long queue in summer clothes at the karak kiosk.
  5: () => B.outdoor('snow', 1000, [180]) + P.snowGround(1000) + P.SHMAGH + P.kiosk(820, 1040, 1) +
    personOn(720, 1190, 0.6, 'shemagh', 'chatter') + personOn(600, 1310, 0.66, 'abaya', 'worried') +
    personOn(470, 1430, 0.72, 'shorts', 'chatter') + personOn(330, 1570, 0.8, 'ghutra', 'deadpan') +
    personOn(170, 1640, 0.52, 'kid', 'worried') +
    shiver(100, 1170, 0.9) + shiver(560, 980, 0.8) +
    shadow(860, 1862, 170) + stikoOn(860, 1860, 1.25, { pose: 'down', face: 'worried' }) +
    P.snowfall([[120, 200, 1.1, 10], [360, 120, 0.9, 30], [560, 260, 1, 0], [300, 420, 0.8, 20], [80, 560, 0.9, 5], [470, 640, 0.7, 25], [1000, 150, 0.9, 15]]),

  // The first Gulf snowman, with ghutra, agal and finjan.
  6: () => B.outdoor('snow', 1380, [130, 600]) + P.snowGround(1380) + P.SHMAGH +
    shadow(380, 1562, 150) + P.snowman(380, 1560, 1.25) +
    shadow(820, 1602, 150) + stikoOn(820, 1600, 1.35, { pose: 'salute', face: 'proud' }) +
    personOn(150, 1800, 0.56, 'kid', 'laughing', 'cheer') + personOn(600, 1850, 0.5, 'shorts', 'laughing', 'cheer') +
    P.snowfall(FLAKES_TOP),

  // A camel slipping on the snowy dunes.
  7: () => B.sky('snow') + at(50, 1110, 0.6, B.palm(0, 0, 'snow')) + B.dunes(1180) +
    camel(580, 1330, 1.15) +
    shadow(170, 1852, 120) + stikoOn(170, 1850, 1.05, { pose: 'laugh', face: 'laughing' }) +
    P.snowfall(FLAKES_TOP),

  // Indoors under a blanket while the air conditioner blows snow.
  8: () => B.room('#E6EEF3', 1733, true) + shadow(540, 1735, 190) + P.airCon(540, 330, 1) +
    P.snowfall([[300, 560, 0.6, 10], [560, 640, 0.55, 30], [760, 540, 0.6, 0], [430, 700, 0.5, 20]]) +
    at(540, 900, 2.3, legs() + P.blanket() + head('deadpan')) +
    shiver(160, 1180, 1.6) + shiver(920, 1180, 1.6),

  // Next day the sun is back: the snowman is a puddle.
  9: () => B.outdoor('melt', 1660) + B.street(1660, 'melt') + P.SHMAGH + P.sun(540, 300, 150) +
    P.heatWaves(120, 1640, 1) + P.heatWaves(990, 1640, 1) +
    P.puddle(290, 1705, 1.05) + shadow(720, 1712, 210) +
    stikoOn(720, 1710, 1.9, { pose: 'holdLow', face: 'sad', held: P.heldGhutra() }) +
    at(720, 1710 - 362 * 1.9, 1.9, drop(84, -10) + drop(-80, 6, 0.8)),

  // Night: Stiko winks and asks the audience.
  10: () => B.outdoor('night', 1500, []) + nightSnow(1500) +
    P.snowfall([[120, 160, 1, 10], [960, 420, 1.1, 30], [880, 640, 0.8, 0], [90, 1500, 0.9, 20], [1000, 1650, 1, 15], [250, 620, 0.8, 40]]) +
    shadow(520, 1888, 240) + at(520, 800, 3.0, stiko({ pose: 'point', face: 'wink' })),
};

module.exports = { W, H, SCENES };
