// Scenes 21 to 30: the haboob day, the karak runs out, twenty home-made cups, back to the rooftop,
// the clap and the rain, Abu Salim's secret, and the outro.
const { GROUND, camC, roofCam, L, P, B, K, T, C, g, line, W, H, person, stk, per, talk, inside, ar, mult, cupBadge, shaken, popIn, withCup, rooftop, SX, FEET, span, walkAlong, turnTo, blurred, cupIn } = require('./kit');
const { seg, lerp, E, wave, bounce, at, scaleAt, rotAt, fade, shadow } = K;
const { wt, we, speechEnd } = T;
const G = GROUND;
const S = `stroke="${C.INK}" stroke-linecap="round" stroke-linejoin="round"`;
const FREEZE1 = speechEnd(1) + 0.1;   // the moment scene 1 froze on

// ---------- local helpers ----------
// The cup badge for n cups, bouncing whenever the count changes at `changed`.
const badgeN = (t, n, changed = -9) => P.badge(W, ar(n), mult(n), seg(t, changed, changed + 0.4), { hot: n >= 10 });
// Dust in the air: a yellow haze and streaks blowing from the right.
const dustAir = (t, a = 1) => `<rect width="${W}" height="${H}" fill="#E2A24F" opacity="${0.22 * a}"/>` +
  Array.from({ length: 10 }, (_, i) => {
    const y = 80 + i * 95, x = W - (((i * 330 + t * 900) % 2500) - 300);
    return line(`M${x} ${y} Q${x + 70} ${y - 18} ${x + 140} ${y}`, 6, '#F3D9A8');
  }).join('');
// Wall calendar with a flipping page; origin at the top center.
function calendar(x, y, day, flip) {
  const page = (n) => `<rect x="-110" y="40" width="220" height="190" rx="10" fill="#fff" ${S} stroke-width="6"/>` + P.txt(0, 182, 110, C.INK, ar(n));
  return g(`translate(${x} ${y})`, `<rect x="-120" y="0" width="240" height="240" rx="16" fill="${C.RED}" ${S} stroke-width="7"/>` + page(day + 1) +
    (flip < 1 ? g(`translate(0 40) scale(1 ${1 - flip}) translate(0 -40)`, page(day)) : '') +
    line('M-60 -14 L-60 26 M60 -14 L60 26', 10));
}
// A polaroid photo of another scene (zoomed on cx, cy by k), for the flashback.
function polaroid(px, py, tilt, scale, body, id, a = 1) {
  const w = W * scale, h = H * scale;
  return `<g opacity="${a}">` + rotAt(tilt, px, py, `<rect x="${px - w / 2 - 18}" y="${py - h / 2 - 18}" width="${w + 36}" height="${h + 80}" rx="8" fill="#fff" ${S} stroke-width="7"/>` +
    `<defs><clipPath id="${id}"><rect width="${W}" height="${H}"/></clipPath></defs>` +
    g(`translate(${px - w / 2} ${py - h / 2}) scale(${scale})`, `<g clip-path="url(#${id})">${body}<rect width="${W}" height="${H}" fill="#E9C58A" opacity="0.3"/></g>`)) + `</g>`;
}
// Draw an earlier scene without anyone's mouth moving.
function still(fn, t, d) {
  const keep = L.getTalk();
  L.setTalk(0);
  const s = fn(t, d);
  L.setTalk(keep);
  return s;
}

// On the roof Stiko faces the haboob, which comes from the right (as in scene 1).
const RT = 0.85;
// Where Stiko's hand is in the world: x and gy his feet, s his scale, arm one arm of his pose, turn his facing.
const handAt = (x, gy, s, arm, turn) => [x + (turn > 0 ? -arm.h[0] : arm.h[0]) * s, gy - 362 * s + arm.h[1] * s];
// Something thrown from a to b along an arc of height h, between t0 and t0 + d: [x, y, p], or null when not flying.
const arc = (t, t0, d, a, b, h) => {
  const p = seg(t, t0, t0 + d);
  if (t < t0 || p >= 1) return null;
  return [lerp(a[0], b[0], p), lerp(a[1], b[1], p) - h * 4 * p * (1 - p), p];
};
// Running: a long, quick stride.
const RUN = 156 * 1.12 * 1.5;

const SCENES = {
  // A week passes. You sip karak by the calendar, the radio warns of a strong haboob, you walk to
  // the window... and the sky turns yellow.
  21: (t) => {
    const today = wt(21, 'اليوم'), radio = wt(21, 'الراديو'), quote = wt(21, 'هبوب'), yellow = wt(21, 'والسما');
    const quoteEnd = yellow - 0.1;
    const dusty = E.inOut(seg(t, yellow, yellow + 1.2));
    let back = B.room('#F6E7D2', 780);
    // The window: blue sky, then yellow with the haboob rising far away.
    const wx = 1440, wy = 380, ww = 640, wh = 440;
    let view = `<rect x="${wx - ww / 2}" y="${wy - wh / 2}" width="${ww}" height="${wh}" fill="#8FD3F5"/>` +
      `<rect x="${wx - ww / 2}" y="${wy - wh / 2}" width="${ww}" height="${wh}" fill="#F4CB76" opacity="${dusty}"/>`;
    for (let i = 0; i < 6; i++) view += `<circle cx="${wx - ww / 2 + 40 + i * 120}" cy="${wy + wh / 2 + 60 - 200 * dusty + 20 * Math.sin(t * 2 + i)}" r="${110 + 20 * (i % 2)}" fill="${['#C98A45', '#B97A3A', '#D59A52'][i % 3]}" ${S} stroke-width="6"/>`;
    for (let i = 0; i < 5; i++) view += `<rect x="${wx - ww / 2 + 30 + i * 130}" y="${wy + wh / 2 - 90 - (i % 2) * 50}" width="90" height="${140 + (i % 2) * 50}" fill="${dusty > 0.5 ? '#D9A867' : '#C2D6E8'}" ${S} stroke-width="4"/>`;
    back += `<defs><clipPath id="w21"><rect x="${wx - ww / 2}" y="${wy - wh / 2}" width="${ww}" height="${wh}"/></clipPath></defs><g clip-path="url(#w21)">${view}</g>` +
      `<rect x="${wx - ww / 2}" y="${wy - wh / 2}" width="${ww}" height="${wh}" rx="8" fill="none" ${S} stroke-width="12"/>` + line(`M${wx} ${wy - wh / 2} L${wx} ${wy + wh / 2} M${wx - ww / 2} ${wy} L${wx + ww / 2} ${wy}`, 10);
    // The calendar flips a week of pages, then «اليوم».
    const fp = seg(t, 0.4, today), day = Math.min(6, Math.floor(fp * 7));
    back += calendar(300, 200, day + 1, fp >= 1 ? 1 : (fp * 7) % 1);
    // The radio on a side table.
    back += `<rect x="960" y="740" width="300" height="30" rx="8" fill="#8A5A33" ${S} stroke-width="6"/>` + line('M990 770 L990 950 M1230 770 L1230 950', 12);
    const speaking = inside(t, quote, quoteEnd);
    const radioSvg = P.radio(1110, 740, 1.0, speaking ? 0.4 + talk(true) : 0);
    // You: sipping, a look at the calendar, a turn to the radio, then a walk to the window.
    const s1 = 1.12, me = walkAlong(t, [[0, 560], [yellow - 0.15, 560], [yellow + 0.85, 1030]], 156 * s1);
    let turn = 0.5;
    if (t > 1.5) turn = turnTo(t, 1.5, 0.5, -0.8, 0.3);
    if (t > radio - 0.15) turn = turnTo(t, radio - 0.15, -0.8, 1, 0.3);
    const o = { pose: 'down', turn, walk: me.walk, face: 'confident', mute: speaking, inHand: cupIn(t) };
    const sip = span(t, 0.35, 1.25, 0.3);
    if (sip > 0) { o.arms = L.lerpPoseT('down', 'drink', sip, turn); if (sip > 0.5) o.face = 'blink'; }
    if (t > quote) o.face = 'surprised';
    if (inside(t, today, radio - 0.15)) o.face = 'lookL';
    const meSvg = shadow(me.x, G, 120) + stk(me.x, G, s1, o) + (t > yellow + 0.9 ? P.exclaim(me.x + 90, 330, 0.7) : '');
    const haze = `<rect width="${W}" height="${H}" fill="#F4CB76" opacity="${0.22 * dusty}"/>`;
    let s;
    if (inside(t, quote - 0.1, quoteEnd)) s = camC(2.0, 1110, 610, blurred(back + meSvg, 7) + radioSvg);
    else if (t < quote) s = camC(1.18, 760, 560, back + radioSvg + meSvg);
    else s = camC(1.02, 960, 540, back + radioSvg + meSvg) + haze;
    return s + P.chip(W, 'اليوم', seg(t, today, today + 0.3) * (1 - seg(t, quote - 0.4, quote - 0.1)));
  },

  // Chaos in the street: people run home, cars crawl with their lights on, and the wall of dust comes closer.
  22: (t, d) => {
    const near = wt(22, 'والهبوب'), again = wt(22, 'وتقرب');
    const grow = E.inOut(seg(t, 0, d));
    let s = B.sky('dust') + g(`translate(${W} 0) scale(-1 1)`, P.haboob(lerp(520, 1150, grow), lerp(340, 40, grow), 760, t));
    s += B.towers(620, 'dust') + B.palm(200, 700, 'dust') + B.houses(740, 'dust') + B.street(740, 'dust');
    // People running home, to the left, away from the haboob, legs going.
    const types = ['man', 'guy', 'mom', 'kid', 'man', 'umFahad', 'guy', 'abuFahad'];
    types.forEach((type, i) => {
      const run = t * (420 + 40 * (i % 3)) + i * 330, x = W + 200 - (run % (W + 500));
      const sc = type === 'kid' ? 0.42 : 0.56;
      s += per(x, 815, sc, type, { face: 'surprised', pose: i % 3 === 0 ? 'scream' : 'run', red: i % 2, flip: true, turn: -1, walk: run / (156 * sc * 1.6), top: [C.RED, '#2EC4B6', C.SUN][i % 3] });
    });
    // Cars crawling with their headlights on, honking.
    [[lerp(1500, 1100, seg(t, 0, d)), C.RED], [lerp(2300, 1750, seg(t, 0, d)), '#F4F4F4']].forEach(([x, col], i) => {
      s += `<path d="M${x - 190 * 1.2} ${G - 80} L${x - 700} ${G - 150} L${x - 700} ${G + 20} Z" fill="#FFF3B0" opacity="0.5"/>`;
      s += P.car(x, G + 10, 1.2, { color: col, flip: true }) + `<circle cx="${x - 228}" cy="${G - 80}" r="14" fill="#FFF3B0" ${S} stroke-width="4"/>`;
      if (t > wt(22, 'والسيارات') && Math.floor(t * 3 + i) % 3 === 0) s += P.exclaim(x - 40, G - 260, 0.6, C.ORANGE);
    });
    s += dustAir(t, 0.4 + 0.8 * grow);
    const z = 1 + 0.14 * E.inOut(seg(t, near, near + 0.9)) + 0.14 * E.inOut(seg(t, again, again + 0.7));
    return shaken(t, again, 0.5, 8, camC(z, lerp(960, 1450, seg(t, near, d)), 470, s));
  },

  // You run to the cafeteria... Abu Salim turns the empty pot over: "Sorry, the karak is finished!
  // The queue drank everything."
  23: (t) => {
    const arrive = wt(23, 'وأبو'), says = wt(23, 'آسف'), queue = wt(23, 'الطابور');
    let back = B.outdoor('dust', 800, [130]) + B.street(800, 'dust') + P.cafeteria(1040, 880, 0.9);
    // Empty cups piled up beside the cafeteria.
    if (t > queue - 0.2) {
      let k = 0;
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5 - r; c++) {
        const p = popIn(t, queue - 0.2 + k++ * 0.03);
        if (p > 0) back += scaleAt(1680, G, p, p, P.karak(1560 + c * 64 + r * 32, G - r * 74, 0.42, { empty: true, steam: false, rot: (c * 13) % 20 - 10 }));
      }
    }
    // Abu Salim outside the shop, facing you, turning the empty pot upside down; one last drop falls.
    const ax = 1420, as = 1.08, hx = ax - 150 * as, hy = G - 362 * as + 40 * as;
    const tp = E.inOut(seg(t, says - 0.4, says + 0.2));
    const aTurn = t < arrive - 0.3 ? 0.3 : turnTo(t, arrive - 0.3, 0.3, -1, 0.3);
    let abu = shadow(ax, G, 110) + per(ax, G, as, 'abuSalim', { face: t > says - 0.4 ? 'sad' : 'confident', pose: 'pour', flip: true, turn: aTurn, talk: talk(t > says) });
    abu += g(`translate(${hx - 10} ${hy + 10 + 40 * tp}) scale(-1 1)`, P.pot(0, 0, 0.55, { rot: 180 * tp, empty: true }));
    if (tp >= 1) { const p = ((t - says - 0.2) % 1.2) / 1.2; abu += `<path d="M${hx - 10} ${hy + 140 + 240 * p} q-9 16 0 22 q9 -6 0 -22 Z" fill="${C.KARAK}" stroke="${C.INK}" stroke-width="3" opacity="${1 - p}"/>`; }
    // You run in from the left and stop short in front of him.
    const me = walkAlong(t, [[0.1, -250], [arrive - 0.1, 1010]], RUN);
    const running = !!me.walk;
    const o = { pose: running ? 'run' : 'down', turn: 1, walk: me.walk, lean: running ? 7 : 0, face: running ? 'determined' : 'surprised', mute: t > says };
    if (t > says + 0.3) { o.face = 'sad'; o.arms = L.lerpPoseT('down', 'shrug', E.inOut(seg(t, queue - 0.1, queue + 0.2)), 1); }
    let meSvg = shadow(me.x, G, 120) + stk(me.x, G, 1.12, o);
    if (running) meSvg += P.speedLines(me.x - 160, G - 230, 0.9, -1);
    const world = back + abu + meSvg;
    let s;
    if (t < arrive - 0.1) s = camC(1.0, 960, 540, world);
    else s = camC(1.35, lerp(1220, 1380, E.inOut(seg(t, queue - 0.3, queue + 0.5))), 600, world);
    return s + dustAir(t, 0.6);
  },

  // Run home to the kitchen and make it yourself: milk, tea, cardamom, sugar, into the pot one by one,
  // a good stir... then one cup, two... twenty!
  24: (t) => {
    const enter = wt(24, 'وتدخل'), milk = wt(24, 'حليب'), tea = wt(24, 'شاي'), card = wt(24, 'هيل'), sug = wt(24, 'سكر');
    const cook = wt(24, 'وتسوي'), one = wt(24, 'كوب'), two = wt(24, 'وكوبين'), twenty = wt(24, 'وعشرين');
    const s1 = 1.12;
    if (t < enter - 0.1) {
      // Running home through the dust.
      let s = B.outdoor('dust', 800, [300, 1500]) + B.street(800, 'dust');
      const me = walkAlong(t, [[0, 1900], [enter - 0.1, 200]], RUN);
      s += shadow(me.x, G, 120) + stk(me.x, G, s1, { pose: 'run', turn: -1, walk: me.walk, lean: 7, face: 'determined' }) + P.speedLines(me.x + 160, G - 230, 0.9, 1);
      return s + dustAir(t, 0.7);
    }
    let s = B.kitchen('#F3EDE2', 760);
    s += `<rect x="1640" y="200" width="220" height="560" fill="#B07D50" ${S} stroke-width="8"/>`;
    const doorOpen = seg(t, enter - 0.1, enter + 0.1);
    s += `<rect x="1640" y="200" width="${220 * (1 - 0.8 * doorOpen)}" height="560" fill="#C98B55" ${S} stroke-width="8"/>`;
    // Stove and pot on the counter.
    const hot = seg(t, cook - 0.3, cook);
    s += P.stove(640, 760, 1.0, hot ? 0.6 + 0.4 * Math.sin(t * 14) : 0) + P.pot(640, 720, 0.9, { empty: t < milk + 0.5, t });
    // Cups appear on the counter behind you: one, two, then twenty.
    const n = t < one ? 0 : t < two ? 1 : t < twenty ? 2 : Math.min(20, 2 + Math.floor(18 * seg(t, twenty, twenty + 0.9)));
    const changed = t < two ? one : t < twenty ? two : twenty + Math.floor(18 * seg(t, twenty, twenty + 0.9)) / 18 * 0.9;
    for (let i = 0; i < n; i++) {
      const r = i < 10 ? 0 : 1, c = i % 10;
      s += P.karak(1160 + c * 48 + r * 24, 760 - r * 84, 0.48, { steam: false });
    }
    // You burst in through the door and stop at the stove, facing it.
    const me = walkAlong(t, [[enter - 0.1, 1760], [enter + 0.55, 860]], RUN);
    const o = { pose: me.walk ? 'run' : 'down', turn: -1, walk: me.walk, lean: me.walk ? 6 : 0, face: 'determined' };
    // Each ingredient: in your hand, then tossed into the pot.
    const items = [[milk, (x, y) => P.milkCarton(x, y, 0.9, -20)], [tea, (x, y) => P.teaBox(x, y, 1.0, 15)], [card, (x, y) => P.cardamom(x, y, 1.2)], [sug, (x, y) => P.sugar(x, y, 0.9)]];
    let fly = '';
    items.forEach(([a, draw]) => {
      const k = span(t, a - 0.35, a, 0.2);
      if (k > 0 && t < a + 0.1) { o.arms = L.lerpPoseT('down', 'cupOut', k, -1); o.inHand = { R: (x, y) => draw(x, y + 30) }; }
      const from = handAt(860, G, s1, L.SIDE.cupOut.R, -1);
      const f = arc(t, a, 0.45, [from[0], from[1] + 30 * s1], [640, 560], 170);
      if (f) fly += scaleAt(f[0], f[1], 1 - 0.5 * f[2], 1 - 0.5 * f[2], draw(f[0], f[1]));
    });
    // A good stir.
    if (inside(t, cook - 0.2, one - 0.25)) {
      const STIR = { R: { s: [35, 114], c: [-50, 120], h: [-143 + 14 * Math.cos(t * 9), 45 + 8 * Math.sin(t * 9)] }, L: L.SIDE.down.L };
      o.arms = STIR; o.face = 'proud';
      const [hx, hy] = handAt(860, G, s1, STIR.R, -1);
      fly += line(`M${hx} ${hy} L650 640`, 12, '#9AA3AD');
    }
    // Then drink, cup after cup.
    if (t > one - 0.25) {
      o.inHand = cupIn(t);
      o.arms = L.lerpPoseOf(L.SIDE.cupOut, L.SIDE.drink, 0.5 - 0.5 * Math.cos(2 * Math.PI * Math.max(0, t - one + 0.25) / 0.8));
      o.face = 'blink';
    }
    const meSvg = P.aura(me.x, G - 280, n / 7, t) + shadow(me.x, G, 120) + stk(me.x, G, s1, o);
    s += meSvg + fly;
    s = t < one - 0.25 ? camC(1.3, 900, 600, s) : camC(1.05, 1080, 560, s);
    return s + (n > 0 ? badgeN(t, n, changed) : '');
  },

  // Back to the rooftop: twenty cups, over a million times stronger. A deep breath... and a clap.
  25: (t, d) => {
    const twenty = wt(25, 'عشرين'), million = wt(25, 'مليون'), wall = wt(25, 'الهبوب'), breath = wt(25, 'تاخذ'), clapAt = wt(25, 'وتصفّق');
    // Slow motion from the clap on.
    const tw = FREEZE1 + (t < clapAt ? t : clapAt + 0.2 * (t - clapAt));
    const closer = E.inOut(seg(t, wall - 0.3, breath));
    const back = E.inOut(seg(t, clapAt + 0.3, d));
    const front = lerp(lerp(900, 1130, closer), 980, back), top = lerp(90, 30, closer);
    const spread = E.inOut(seg(t, breath + 0.5, clapAt - 0.1)), clapP = E.in(seg(t, clapAt - 0.1, clapAt + 0.05));
    let armsPose = L.poseT('armsUp', RT);
    if (spread > 0) armsPose = L.lerpPoseT('armsUp', 'clapOpen', spread, RT);
    if (clapP > 0) armsPose = L.lerpPoseT('clapOpen', 'clap', clapP, RT);
    const hands = handAt(SX, FEET, 0.95, L.poseT('clap', RT).R, RT);
    let over = '';
    if (t > clapAt) {
      for (let i = 0; i < 3; i++) {
        const p = seg(t, clapAt + i * 0.35, clapAt + 2.2 + i * 0.35);
        if (p > 0) over += P.ring(hands[0], hands[1], 30 + 1500 * E.out(p), 40 * (1 - p) + 6, 1 - p);
      }
    }
    let face = 'determined';
    if (inside(t, breath, clapAt - 0.1)) face = 'blink';
    if (t > clapAt - 0.1) face = 'strain';
    if (t > clapAt + 0.6) face = 'proud';
    const world = rooftop(tw, {
      front, top, armsPose, inhale: Math.sin(Math.PI * seg(t, breath, clapAt - 0.1)), turn: RT,
      power: lerp(1.2, 3, seg(t, twenty, million + 0.5)), face, cupsShown: 20, over,
    });
    // Camera: close on you (where scene 1 froze), wide when the wall is in front of you, then in for the clap.
    const z = 1 - E.inOut(seg(t, wall - 0.3, wall + 0.9)) + 0.6 * E.inOut(seg(t, breath, clapAt));
    let s = shaken(t, clapAt, 0.8, 26, roofCam(Math.min(1, z), t < wall ? 1 : 0, world));
    // Play sign: the frozen picture starts again.
    s += `<g opacity="${1 - seg(t, 0.3, 0.9)}"><path d="M90 80 L90 176 L170 128 Z" fill="#fff" stroke="${C.INK}" stroke-width="6" stroke-linejoin="round"/></g>`;
    // "Over a million": the number fills the sky for a moment.
    const big = popIn(t, million - 0.2, 0.4) * (1 - seg(t, million + 1.4, million + 1.8));
    if (big > 0) s += scaleAt(760, 170, big, big, `<rect x="320" y="80" width="880" height="180" rx="60" fill="${C.ORANGE}" ${S} stroke-width="9"/>` + P.txtL(760, 215, 120, '#fff', mult(20)));
    // The clap: a short burst of light.
    if (t > clapAt) s += `<rect width="${W}" height="${H}" fill="#fff" opacity="${0.55 * (1 - seg(t, clapAt, clapAt + 0.35))}"/>`;
    return s + cupBadge(t, 20, twenty);
  },

  // The clap blows the haboob back to the desert and pushes the clouds over the city... and it rains in midsummer.
  26: (t, d) => {
    const desert = wt(26, 'للصحرا'), clouds = wt(26, 'وتدف'), rainAt = wt(26, 'ينزل');
    const away = E.inOut(seg(t, 0, desert + 0.8));
    const dustA = 1 - seg(t, 0.6, desert + 0.8), rainA = seg(t, clouds, rainAt);
    const wet = seg(t, rainAt - 0.3, rainAt + 0.5);
    let extra = fade(dustA, B.sky('dust')) + fade(rainA, B.sky('rain'));
    extra += g(`translate(${W} 0) scale(-1 1)`, P.haboob(lerp(980, -600, away), lerp(30, 160, away), 760, t * 2));
    // Clouds pushed in from the left over the city.
    [[260, 150, 1.4], [700, 250, 1.2], [1100, 130, 1.6], [1500, 240, 1.3], [1820, 150, 1.4]].forEach(([x, y, k], i) => {
      const p = E.out(seg(t, clouds + i * 0.12, clouds + 1.4 + i * 0.12));
      if (p > 0) extra += P.cloud(lerp(-500 - i * 200, x, p), y + 6 * Math.sin(t * 1.5 + i), k, wet > 0.5 ? '#7F8CA3' : '#A9B4C6');
    });
    let armsPose = L.poseT('clap', RT);
    const up = E.inOut(seg(t, rainAt, rainAt + 0.6));
    if (t > desert) armsPose = L.lerpPoseT('clap', 'down', E.inOut(seg(t, desert, desert + 0.6)), RT);
    if (up > 0) armsPose = L.lerpPoseT('down', 'armsUp', up, RT);
    let face = 'proud';
    if (t > clouds) face = 'lookUp';
    if (t > rainAt) face = 'laughing';
    let over = '';
    const hands = handAt(SX, FEET, 0.95, L.poseT('clap', RT).R, RT);
    const ringP = seg(t, -0.6, 1.2);
    if (ringP < 1) over += P.ring(hands[0], hands[1], 600 + 1600 * ringP, 30 * (1 - ringP) + 4, 1 - ringP);
    const world = rooftop(t + 60, { haboobOn: false, mode: 'day', extra, armsPose, turn: RT, power: lerp(2.5, 0.8, seg(t, 0, 3)), face, cupsShown: 20, runners: false, over });
    let s = roofCam(0.5 * (1 - E.out(seg(t, 0, 1.6))), 0, world);
    s += `<rect width="${W}" height="${H}" fill="#E2A24F" opacity="${0.16 * dustA}"/><rect width="${W}" height="${H}" fill="#4E5A70" opacity="${0.22 * rainA}"/>`;
    if (wet > 0) s += P.rain(t, W, H, 90, wet);
    return s + cupBadge(t, 20, 0);
  },

  // Everyone celebrates in the rain. Abu Salim walks over and calls you, you follow him, he puts one
  // finger under the cafeteria... and lifts it.
  27: (t) => {
    const come = wt(27, 'وأبو'), says = wt(27, 'تعال'), finger = wt(27, 'يحط'), raise = wt(27, 'ويرفعها');
    let s = B.outdoor('rain', 800, [130, 1840]) + B.street(800, 'rain');
    for (let i = 0; i < 4; i++) s += `<ellipse cx="${200 + i * 480}" cy="${G + 70}" rx="${120 + 20 * (i % 2)}" ry="18" fill="#8FA3BD" opacity="0.6"/>`;
    // The crowd dancing in the rain on the right.
    [['man', 1500], ['kid', 1630], ['mom', 1740], ['guy', 1860]].forEach(([type, x], i) => {
      const wow = t > raise + 0.2;
      s += per(x, G - 40 + bounce(t, 1.8, 14, i * 0.25), type === 'kid' ? 0.52 : 0.72, type, { face: wow ? 'surprised' : 'laughing', pose: wow ? 'scream' : i % 2 ? 'cheer' : 'wave', red: true, turn: wow ? -0.8 : Math.sin(t * 1.3 + i) * 0.6, top: ['#2EC4B6', C.RED][i % 2] });
    });
    // Abu Salim walks over to you, waves you closer, turns to the shop and lifts it on one finger.
    const as = 1.08, a = walkAlong(t, [[come - 0.3, 1060], [come + 0.6, 760]], 156 * as), ax = a.x;
    const aTurn = t < finger - 0.3 ? -1 : turnTo(t, finger - 0.3, -1, 1, 0.3);
    const bend = E.inOut(seg(t, finger, finger + 0.6)), lift = E.inOut(seg(t, raise - 0.1, raise + 0.7));
    let over = {}, pose = 'down';
    if (t > says - 0.2 && t < finger) over = { L: { s: [-52, 116], c: [-140, 120], h: [-170 + 20 * Math.sin(t * 10), 60] } };
    if (bend > 0) { over = { R: { s: [50, 114], c: [lerp(78, 130, bend), lerp(190, 220, bend)], h: [lerp(70, 200, bend), lerp(246, 330, bend)], kind: 'point' } }; }
    if (lift > 0) { pose = 'lift'; over = { R: { s: [50, 114], c: [lerp(130, 90, lift), lerp(220, 40, lift)], h: [lerp(200, 96, lift), lerp(330, -150, lift)], kind: 'point' } }; }
    const cafX = lerp(1170, ax + 96 * as, lift), cafY = lerp(G, G - 362 * as - 150 * as - 8, lift), cs = 0.62;
    s += shadow(cafX, G, 200 * (1 - 0.5 * lift));
    if (lift <= 0) s += P.cafeteria(cafX, cafY, cs);
    s += shadow(ax, G, 110) + per(ax, G, as, 'abuSalim', { face: lift > 0 ? 'confident' : 'laughing', pose, over, turn: aTurn, walk: a.walk, talk: talk(inside(t, says, finger)) });
    if (lift > 0) s += rotAt(3 * Math.sin(t * 3) * lift, cafX, cafY, P.cafeteria(cafX, cafY, cs));
    if (lift >= 1) for (let i = 0; i < 2; i++) { const p = ((t - raise) * 0.8 + i * 0.5) % 1; s += fade(1 - p, P.note(ax - 130 - 50 * p, 470 - 140 * p, 0.8, -15)); }
    // You: celebrating in the rain, then you turn to him, follow him over, and your jaw drops.
    const me = walkAlong(t, [[0, 260], [says + 0.3, 260], [finger + 0.2, 440]], 156 * 1.1);
    const o = { pose: 'down', turn: t < come ? 0.2 : turnTo(t, come, 0.2, 1, 0.3), walk: me.walk, face: 'laughing', mute: inside(t, says, finger) };
    if (t < come + 0.2) { o.arms = L.poseT('armsUp', o.turn); }
    if (t > says) o.face = 'confident';
    if (t > raise) { o.face = 'surprised'; o.arms = L.lerpPoseT('down', 'shrug', E.inOut(seg(t, raise, raise + 0.3)), 1); }
    s += shadow(me.x, G, 120) + stk(me.x, G + (t < come ? bounce(t, 1.8, 14) : 0), 1.1, o);
    if (t > raise + 0.3) s += P.exclaim(me.x + 60, 360, 0.8);
    return s + `<rect width="${W}" height="${H}" fill="#4E5A70" opacity="0.12"/>` + P.rain(t, W, H, 70, 1);
  },

  // The secret: remember "the strongest one in this story isn't you"? The clues... and Abu Salim winks: "thirty years".
  28: (t) => {
    const smile = wt(28, 'يبتسم'), says = wt(28, 'أنا'), thirty = wt(28, 'ثلاثين'), close = wt(28, 'أبو') - 0.2;
    if (t < close) {
      const A = require('./scenes-a').SCENES, Bs = require('./scenes-b').SCENES;
      let s = `<rect width="${W}" height="${H}" fill="#FFF4DE"/>`;
      for (let i = 0; i < 6; i++) s += line(`M${200 + i * 320} ${H} Q${170 + i * 320} ${H - 60} ${200 + i * 320} ${H - 120} Q${230 + i * 320} ${H - 180} ${200 + i * 320} ${H - 240}`, 8, '#F3E2C6');
      const shots = [
        [wt(28, 'تذكر') - 0.2, 1460, 430, 5, K.cam(1.7, 1150, 600, still(A[2], wt(2, 'وأقوى') + 1.2, T.D[1]))],
        [wt(28, 'أقوى') - 0.2, 960, 560, -4, K.cam(1.8, 1360, 470, still(A[3], 4.3, T.D[2]))],
        [wt(28, 'مو') - 0.3, 460, 430, 4, still(Bs[16], 12.4, T.D[15])],
      ];
      shots.forEach(([a, x, y, tilt, body], i) => {
        const p = E.back(seg(t, a, a + 0.45));
        if (p > 0) s += scaleAt(x, y, p, p, polaroid(x, y, tilt, 0.34, body, 'fb' + i));
      });
      if (t > wt(28, 'أنت') - 0.1) s += P.question(W / 2, 250 + 10 * Math.sin(t * 4), 1.2 * popIn(t, wt(28, 'أنت') - 0.1));
      return s;
    }
    // Close on Abu Salim, cup in hand: he looks over at you, then to us with a wink...
    // "I've been drinking karak for thirty years."
    let s = B.sky('morning') + P.cafeteria(960, 1250, 1.8);
    const k = lerp(2.1, 2.3, seg(t, close, close + 3));
    let face = 'confident';
    if (inside(t, smile, says - 0.2)) face = 'wink';
    if (t > says) face = 'proud';
    const turn = t < smile ? -0.6 : turnTo(t, smile, -0.6, 0, 0.3);
    const ox = 960, oy = G + 520 - 362 * k;
    s += per(960, G + 520, k, 'abuSalim', { face, pose: 'down', turn, over: { R: { s: [50, 114], c: [120, 150], h: [96, 90] } }, talk: talk(t > says) });
    s += P.karak(ox + 102 * k, oy + 120 * k, 0.5 * k, { t });
    if (inside(t, smile, smile + 0.8)) s += P.sparkle(ox - 60 * k, oy - 40 * k, 1.2 * popIn(t, smile), t * 200);
    return s + P.chip(W, '٣٠ سنة', popIn(t, thirty - 0.1));
  },

  // From that day on, every morning, the two strongest men in the neighborhood drink karak together.
  29: (t, d) => {
    const two = wt(29, 'أقوى'), drink = wt(29, 'يشربون');
    let s = B.outdoor('morning', 800, [130, 1840]) + B.street(800, 'morning');
    s += `<circle cx="1640" cy="190" r="90" fill="${C.SUN}" ${S} stroke-width="7"/>`;
    s += P.cafeteria(1360, 880, 0.9) + P.chair(1720, 950, 0.75) + P.chair(1820, 958, 0.75, '#3FB27F');
    const cheers = span(t, two - 0.15, drink - 0.25, 0.25), sip = span(t, drink, d, 0.3);
    // Abu Salim waits with his cup; you walk over to him. Face to face: cheers, then a sip together.
    const ax = 560, as = 1.12;
    const aOver = sip > 0 ? { R: { s: [50, 114], c: [96, 170], h: [40, 70] } } : cheers > 0.5 ? { R: { s: [50, 114], c: [110, 100], h: [150, 14] } } : { R: { s: [50, 114], c: [110, 150], h: [150, 92] } };
    s += shadow(ax, G, 110) + per(ax, G, as, 'abuSalim', { face: sip > 0.5 ? 'blink' : 'laughing', pose: 'down', turn: 1, over: aOver });
    s += P.karak(ax + aOver.R.h[0] * as + 6, G - 362 * as + (aOver.R.h[1] + 34) * as, 0.5 * as, { t });
    const me = walkAlong(t, [[0, 1250], [1.3, 900]], 156 * 1.12);
    const o = { pose: 'down', turn: -1, walk: me.walk, face: 'laughing', inHand: cupIn(t) };
    if (!me.walk && t > 1.3) o.arms = L.lerpPoseT('down', 'cupOut', E.inOut(seg(t, 1.3, 1.6)), -1);
    if (cheers > 0) o.arms = L.lerpPoseOf(L.SIDE.cupOut, L.SIDE.cheers, cheers);
    if (sip > 0) { o.arms = L.lerpPoseOf(L.SIDE.cupOut, L.SIDE.drink, sip); if (sip > 0.5) o.face = 'blink'; }
    s += shadow(me.x, G, 120) + stk(me.x, G, 1.12, o);
    if (cheers > 0.9) s += P.sparkle(ax + 150 * as + 2, G - 362 * as + 10, popIn(t, two + 0.1) * 1.1, t * 150);
    const z = E.inOut(seg(t, 0, d));
    return camC(1.12 - 0.12 * z, lerp(800, 960, z), lerp(600, 540, z), s);
  },

  // Outro to the camera: karak really only gives you sugar. How many cups would you drink?
  // And what should the next video be about? Write it in the comments.
  30: (t, d) => {
    const truth = wt(30, 'ما'), sugarAt = wt(30, 'سكر'), dont = wt(30, 'فلا'), you = wt(30, 'وأنت');
    const ask = wt(30, 'كم'), next = wt(30, 'وعن'), write = wt(30, 'اكتبوا'), bye = we(30, 'التعليقات') - 0.1;
    let s = `<rect width="${W}" height="${H}" fill="#FFF4DE"/>`;
    for (let i = 0; i < 6; i++) s += line(`M${200 + i * 320} 200 Q${170 + i * 320} 150 ${200 + i * 320} 100 Q${230 + i * 320} 50 ${200 + i * 320} 0`, 8, '#F3E2C6');
    const sx = 960, ss = 1.7;
    let o = withCup('cupOut', t), face = 'confident', headRot = 0;
    if (inside(t, truth, sugarAt - 0.4)) { face = 'deadpan'; headRot = wave(t, 3, 8); }
    if (inside(t, sugarAt - 0.4, dont)) face = 'wink';
    if (inside(t, dont, you)) { o = { pose: 'point', front: '' }; face = 'determined'; headRot = 0; }
    if (inside(t, you, next)) { o = { pose: 'shrug' }; face = 'surprised'; }
    if (inside(t, next, write)) { o = { pose: 'pointBack' }; face = 'lookL'; }
    if (inside(t, write, bye)) { o = { pose: 'pointBack' }; face = 'confident'; }
    if (t > bye) { o = { pose: 'wave' }; face = 'wink'; }
    // Finger wag for "don't drink twenty cups".
    const wag = inside(t, dont, you) ? 14 * Math.sin(t * 14) : 0;
    s += stk(sx, G + 60, ss, { ...o, face, headRot, arms: wag ? { R: { s: [50, 114], c: [100, 136], h: [132 + wag, 60], kind: 'point' } } : undefined });
    // Sugar cubes pop up around the cup.
    if (inside(t, sugarAt - 0.1, dont)) [[1400, 330], [1500, 520], [1390, 700]].forEach(([x, y], i) => { const p = popIn(t, sugarAt - 0.1 + i * 0.12); if (p > 0) s += scaleAt(x, y, p, p, P.sugar(x, y, 1.1)); });
    // Twenty cups crossed out.
    if (inside(t, dont, you + 0.2)) {
      const p = popIn(t, dont);
      let row = '';
      for (let i = 0; i < 10; i++) row += P.karak(250 + (i % 5) * 86, 470 + Math.floor(i / 5) * 130, 0.6, { steam: false });
      s += scaleAt(420, 420, p, p, row + line('M180 300 L680 600 M680 300 L180 600', 26, C.RED));
    }
    // "How many cups would you drink?"
    if (inside(t, ask - 0.6, next)) {
      const p = popIn(t, ask - 0.6);
      s += scaleAt(420, 470, p, p, P.karak(420, 560, 1.4, { t }) + P.question(560, 470, 1.1));
    }
    // "What should the next video be about?": an empty video card with a question mark.
    if (inside(t, next - 0.1, write)) {
      const p = popIn(t, next - 0.1);
      const card = `<rect x="170" y="300" width="520" height="320" rx="34" fill="${C.NAVY}" ${S} stroke-width="9"/>` +
        `<circle cx="430" cy="460" r="74" fill="${C.ORANGE}" ${S} stroke-width="7"/><path d="M405 420 L405 500 L470 460 Z" fill="#fff"/>` +
        P.question(640, 330, 0.9, C.SUN);
      s += scaleAt(430, 460, p, p, card);
    }
    // "Write it in the comments."
    if (t > write - 0.05) {
      const p = popIn(t, write - 0.05);
      s += scaleAt(470, 480, p, p, P.bubble(470, 480, 1.8, -4, C.PURPLE, 'cup') + P.bubble(520, 640, 1.3, 3, C.ORANGE, 'heart'));
    }
    if (t > bye) s += P.sparkle(1280, 330, popIn(t, bye + 0.3), t * 150);
    return s;
  },
};

module.exports = { SCENES };
