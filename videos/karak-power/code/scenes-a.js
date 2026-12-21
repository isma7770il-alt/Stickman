// Scenes 1 to 10: the cold open on the rooftop, the rewind, the discovery and cups 1 to 6.
// Every scene is a function (t, d) -> SVG, where t is the time inside the scene and d its length.
// Key moments are placed on the words of the voice with wt(scene, word).
const { GROUND, camC, roofCam, L, P, B, K, T, C, g, line, W, H, person, silhouette, stk, per, talk, inside, cupBadge, shaken, popIn, withCup, rooftop, walkAlong, turnTo, blurred, cupIn, span } = require('./kit');
const { seg, lerp, E, wave, bounce, at, scaleAt, rotAt, fade, shadow } = K;
const { wt, we, speechEnd } = T;
const G = GROUND;

// Scene 3: the street in front of Abu Salim's cafeteria, with a wide pavement to stand on.
function cafeStreet(t) {
  let s = B.outdoor('morning', 840, [130, 1580, 1840]);
  s += `<rect x="0" y="840" width="${W}" height="160" fill="#E8D9BF"/>`;
  for (let x = 100; x < W + 100; x += 170) s += line(`M${x} 846 L${x - 50} 996`, 3, '#D3C09E');
  s += line(`M0 900 L${W} 900`, 3, '#D3C09E') + line(`M0 840 L${W} 840`, 5);
  s += `<rect x="0" y="1000" width="${W}" height="80" fill="#9A9DA3"/>` + line(`M0 1000 L${W} 1000`, 5);
  return s;
}
// Scene 6: the living room in the afternoon, sun through the window.
function homeRoom() {
  let s = B.room('#F3E3CC', 780);
  s += `<ellipse cx="900" cy="985" rx="520" ry="70" fill="#C2504A" stroke="${C.INK}" stroke-width="6"/><ellipse cx="900" cy="985" rx="450" ry="48" fill="none" stroke="#F2C14E" stroke-width="8" stroke-dasharray="24 16"/>`;
  s += B.windowView(1080, 330, 0.75, 'day') + `<path d="M930 450 L1230 450 L1440 1000 L980 1000 Z" fill="#FFF4D6" opacity="0.35"/>`;
  s += `<rect x="300" y="200" width="200" height="140" rx="8" fill="#FFD98A" stroke="${C.INK}" stroke-width="7"/>` + line('M318 322 L370 262 L410 300 L450 240 L482 322', 6, '#3FB27F');
  s += `<rect x="560" y="230" width="110" height="140" rx="8" fill="#BFE3FF" stroke="${C.INK}" stroke-width="7"/>` + `<circle cx="615" cy="290" r="26" fill="#fff" stroke="${C.INK}" stroke-width="5"/>`;
  // Floor lamp on the left, the open door on the right, a side table and a plant.
  s += line('M150 950 L150 470', 10) + `<path d="M90 470 L210 470 L180 380 L120 380 Z" fill="#FFE6A8" stroke="${C.INK}" stroke-width="7"/>` + `<ellipse cx="150" cy="952" rx="50" ry="12" fill="${C.INK}"/>`;
  s += `<rect x="1700" y="330" width="210" height="452" fill="#7A5232" stroke="${C.INK}" stroke-width="8"/><rect x="1716" y="346" width="178" height="436" fill="#FFF1D0"/>` +
    `<path d="M1716 346 L1650 320 L1650 812 L1716 782 Z" fill="#B47740" stroke="${C.INK}" stroke-width="7"/><circle cx="1666" cy="570" r="8" fill="${C.SUN}" stroke="${C.INK}" stroke-width="4"/>`;
  s += `<rect x="1540" y="${G - 182}" width="150" height="22" rx="6" fill="#B47740" stroke="${C.INK}" stroke-width="6"/>` + line(`M1560 ${G - 160} L1556 ${G} M1670 ${G - 160} L1674 ${G}`, 9);
  s += `<path d="M1830 ${G} L1810 ${G - 110} L1900 ${G - 110} L1880 ${G} Z" fill="#E07A4F" stroke="${C.INK}" stroke-width="6"/>` +
    [[-50, -230], [0, -260], [40, -220], [-20, -200]].map(([dx, dy]) => line(`M1855 ${G - 110} Q${1855 + dx / 2} ${G - 160} ${1855 + dx} ${G + dy}`, 12, '#3FB27F')).join('');
  return s;
}

// Scene 1 freezes on this moment; scene 2 shows the same picture as a photo.
const FREEZE = speechEnd(1) + 0.1;
// On the roof you face the haboob, which comes from the right.
const ROOF_TURN = 0.85;
function scene1(t) {
  const tf = Math.min(t, FREEZE);
  const world = rooftop(tf, {
    turn: ROOF_TURN,
    front: lerp(620, 900, seg(tf, 0, FREEZE)), top: lerp(170, 90, seg(tf, 0, FREEZE)),
    arms: seg(tf, wt(1, 'وترفع'), wt(1, 'وترفع') + 0.9),
    inhale: Math.sin(Math.PI * seg(tf, wt(1, 'تاخذ'), wt(1, 'وترفع'))),
    face: inside(tf, wt(1, 'نفس'), wt(1, 'وترفع')) ? 'blink' : 'determined',
    cupsShown: Math.round(20 * seg(tf, wt(1, 'وحولك'), wt(1, 'فاضية'))),
  });
  const z = E.inOut(seg(tf, wt(1, 'إلا') - 0.2, wt(1, 'إلا') + 1.2)), push = E.inOut(seg(tf, wt(1, 'تاخذ'), FREEZE));
  return roofCam(z, push, world);
}
// Scan lines and the ◀◀ sign drawn over a picture while it rewinds.
const rewindLines = (t) => Array.from({ length: 6 }, (_, i) => `<rect x="0" y="${(i * 190 + t * 3000) % H}" width="${W}" height="26" fill="#fff" opacity="0.5"/>`).join('') + P.txt(W / 2, H / 2 + 90, 300, '#fff', '◀◀');

const SCENES = {
  // The cold open: the haboob is coming, everyone runs home except you, on the roof.
  1: (t) => {
    let s = scene1(t);
    if (t >= FREEZE) {
      // Freeze frame: everything stops, a pause sign in the corner.
      s += `<rect width="${W}" height="${H}" fill="#fff" opacity="0.12"/>`;
      s += `<g opacity="${seg(t, FREEZE, FREEZE + 0.2)}"><rect x="90" y="80" width="30" height="96" rx="8" fill="#fff" stroke="${C.INK}" stroke-width="6"/><rect x="140" y="80" width="30" height="96" rx="8" fill="#fff" stroke="${C.INK}" stroke-width="6"/></g>`;
    }
    return s;
  },

  // "Wait... let me take you back a week." The frozen picture becomes a photo, and a mystery man appears.
  2: (t) => {
    const back = seg(t, wt(2, 'أرجعك'), wt(2, 'لورا') + 0.5);
    const photoT = back > 0 ? lerp(FREEZE, 0, E.inOut(back)) : FREEZE;
    let s = B.sky('morning') + `<rect y="${G}" width="${W}" height="${H - G}" fill="#F0D9B5"/>` + line(`M0 ${G} L${W} ${G}`, 6);
    for (let i = 0; i < 6; i++) s += line(`M${200 + i * 320} 160 Q${170 + i * 320} 110 ${200 + i * 320} 60 Q${230 + i * 320} 10 ${200 + i * 320} -40`, 8, '#F3E2C6');
    // The photo: the frozen rooftop, rewinding while he says "back a week".
    const pic = `<defs><clipPath id="pc"><rect width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#pc)">` + scene1(photoT) + `</g>` +
      (back > 0 && back < 1 ? rewindLines(t) : '') + (back >= 1 ? `<rect width="${W}" height="${H}" fill="#E9C58A" opacity="0.35"/>` : '');
    const px = 560, py = 440, tilt = -4 + 2 * Math.sin(t * 1.3);
    s += rotAt(tilt, px, py, `<rect x="${px - 420}" y="${py - 248}" width="840" height="528" rx="10" fill="#fff" stroke="${C.INK}" stroke-width="8"/>` +
      g(`translate(${px - 403} ${py - 227}) scale(0.42)`, pic));
    // The mystery man: an ink silhouette holding a karak cup, with a question mark.
    const m = popIn(t, wt(2, 'وأقوى'), 0.45);
    if (m > 0) {
      const mx = 1150, ms = 1.0;
      s += scaleAt(mx, G, m, m, shadow(mx, G, 110) + g(`translate(${mx} ${G - 362 * ms}) scale(${ms})`, silhouette('abuSalim', { pose: 'hold' })) +
        P.karak(mx + 28 * ms, G - 362 * ms + 210 * ms, 0.5, { t }));
      s += P.question(mx, 360 + 10 * Math.sin(t * 4), 1.2 * m);
    }
    // Stiko walks in, points back at the photo, turns to the man, then to you.
    const me = walkAlong(t, [[0, 2050], [1.15, 1590]], 156 * 1.2);
    const o = { pose: 'down', face: 'confident', turn: -1, walk: me.walk };
    if (t > wt(2, 'خلني')) { o.pose = 'pointBack'; o.turn = turnTo(t, wt(2, 'خلني'), -1, -0.3); }
    if (t > wt(2, 'أغرب')) { o.pose = 'shrug'; o.face = 'surprised'; o.turn = turnTo(t, wt(2, 'أغرب'), -0.3, 0, 0.2); }
    if (t > wt(2, 'وأقوى')) { o.pose = 'point'; o.face = 'confident'; o.turn = turnTo(t, wt(2, 'وأقوى'), 0, -1); }
    if (t > wt(2, 'مو')) { o.pose = 'point'; o.face = 'wink'; o.turn = turnTo(t, wt(2, 'مو'), -1, 0, 0.2); }
    s += shadow(me.x, G, 130) + stk(me.x, G, 1.2, o);
    return s;
  },

  // A week earlier at Abu Salim's cafeteria. You walk up and he hands you your karak through the
  // window; you sip it like every day while, behind you, he carries a full gas cylinder over his
  // head, whistling. Close-up: you take out your phone... and it breaks in your hand.
  3: (t) => {
    const cut = wt(3, 'وفجأة') - 0.05, grab = wt(3, 'تمسك'), crack = wt(3, 'وينكسر');
    const sip0 = wt(3, 'تشرب'), sip1 = wt(3, 'مثل') - 0.1;
    const ss = 1.0, SXs = 1131, head = G - 362 * ss;
    const reach0 = 0.8, hand = 1.3, back0 = 1.3;
    const cafX = 760, cafY = 860, cafS = 1.15;
    // Where Abu Salim's cup meets your hand (screen), and your hand there in your own units.
    const meet = [-104, 37];
    let back = cafeStreet(t);
    // A neighbour strolls by in the distance.
    const nb = walkAlong(t, [[0, 1990], [6, 1230]], 156 * 0.42);
    back += per(nb.x, 862, 0.42, 'guy', { walk: nb.walk, turn: -1, top: '#3FA7F5', pants: C.NAVY });
    // Behind you: Abu Salim walks out with the gas cylinder over his head (drawn before the shop,
    // so he steps out from behind it).
    const ab = walkAlong(t, [[0, 980], [3.0, 980], [cut + 0.4, 1650]], 156 * 0.9);
    if (t > 3.0) {
      back += shadow(ab.x, 925, 80) + per(ab.x, 925, 0.9, 'abuSalim', { walk: ab.walk, turn: 1, face: 'proud', pose: 'lift', add: P.gasCylinder(96, -128, 0.75) });
      for (let i = 0; i < 3; i++) { const p = (t * 0.7 + i / 3) % 1; back += fade(1 - p, P.note(ab.x + 90 + 70 * p, 520 - 120 * p, 0.8, 10 * Math.sin(t * 3 + i))); }
    }
    // Abu Salim inside the window: holds your cup, hands it over, then goes out the back.
    let win = '';
    if (t < 2.9) {
      const xa = lerp(110, -300, E.in(seg(t, 2.2, 2.9)));
      const ext = E.inOut(seg(t, 0.45, 1.0)) * (1 - E.inOut(seg(t, hand, hand + 0.45)));
      const over = { R: { s: [50, 114], c: [lerp(84, 130, ext), lerp(186, 110, ext)], h: [lerp(28, 176, ext), lerp(176, 60, ext)] } };
      const cup = t < hand ? P.karak(over.R.h[0] + 6, over.R.h[1] + 34, 0.5, { t }) : '';
      win = `<defs><clipPath id="win3"><rect x="-250" y="-330" width="500" height="170"/></clipPath></defs><g clip-path="url(#win3)">` +
        g(`translate(${xa} -235) scale(0.7)`, person('abuSalim', { face: t > hand ? 'proud' : 'confident', pose: 'hold', over, turn: 0.7 }) + cup) + '</g>';
    }
    back = back.replace('<!--shop-->', '') + P.cafeteria(cafX, cafY, cafS, { inside: win }) + P.chair(1330, 935, 0.7) + P.chair(1450, 945, 0.7, '#3FB27F');
    // You: walk up, take the cup, then sip.
    const me = walkAlong(t, [[0, 1400], [0.95, SXs]], 156 * ss);
    const o = { pose: 'down', turn: -1, walk: me.walk, face: 'confident', inHand: t > hand ? cupIn(t) : {} };
    const r = E.inOut(seg(t, reach0, hand)) * (1 - E.inOut(seg(t, back0, back0 + 0.45)));
    if (r > 0) o.arms = { R: { s: [35, 114], c: [lerp(40, -10, r), lerp(174, 150, r)], h: [lerp(16, meet[0], r), lerp(230, meet[1], r)] } };
    const sip = E.inOut(seg(t, sip0, sip0 + 0.3)) * (1 - E.inOut(seg(t, sip1, sip1 + 0.3)));
    if (sip > 0) { o.arms = L.lerpPoseOf(L.SIDE.down, L.SIDE.drink, sip); o.turn = lerp(-1, -0.7, sip); o.face = sip > 0.5 ? 'blink' : 'confident'; }
    if (t > sip1 + 0.3) { o.turn = -0.7; o.face = 'proud'; }
    if (t < cut) {
      const s = back + shadow(me.x, G, 120) + stk(me.x, G, ss, o);
      return camC(1.24 + 0.05 * seg(t, 0, cut), 930, 600, s) + g('translate(560 0)', P.chip(W, 'قبل أسبوع', Math.min(seg(t, 0.25, 0.5), 1 - seg(t, 3.2, 3.6))));
    }
    // Close-up: the phone.
    const lift = E.out(seg(t, grab, grab + 0.35));
    const c = { pose: 'down', turn: t > crack ? lerp(-0.35, 0, seg(t, crack, crack + 0.15)) : -0.35, face: t > crack ? 'surprised' : t > grab ? 'lookL' : 'confident', inHand: { ...cupIn(t) } };
    c.arms = { L: { s: [-52, 116], c: [lerp(-80, -110, lift), lerp(172, 190, lift)], h: [lerp(-74, -100, lift), lerp(228, 130, lift)] } };
    if (t > grab && t < crack) c.inHand.L = (x, y) => P.phone(x, y - 30, 0.55);
    if (t >= crack) c.inHand.L = (x, y) => P.shards(x, y - 30, 0.7, seg(t, crack, crack + 0.9));
    let s = blurred(back, 6) + shadow(SXs, G, 120) + stk(SXs, G, ss, c);
    if (t > crack) s += fade(1 - seg(t, crack + 0.35, crack + 0.8), P.exclaim(SXs + 150, head + 20, 0.7));
    s = camC(2.0 + 0.12 * seg(t, cut, crack), SXs - 30, head + 70, s);
    return shaken(t, crack, 0.45, 16, s);
  },

  // The rule: every cup doubles your strength. 1 cup ×2, 2 cups ×4, 10 cups ×1024.
  4: (t) => {
    const r1 = wt(4, 'كوب', 2), m1 = wt(4, 'مرتين', 2), r2 = wt(4, 'كوبين'), m2 = wt(4, 'أربع'), r3 = wt(4, 'عشرة'), m3 = wt(4, 'ألف');
    let s = B.sky('morning') + `<rect y="${G}" width="${W}" height="${H - G}" fill="#F0D9B5"/>` + line(`M0 ${G} L${W} ${G}`, 6);
    // Board on the right: cups, an arrow, and how much stronger.
    s += `<rect x="900" y="120" width="940" height="720" rx="40" fill="#fff" stroke="${C.INK}" stroke-width="8"/>`;
    const rows = [[r1, m1, 1, '×٢', 270], [r2, m2, 2, '×٤', 480], [r3, m3, 10, '×١٠٢٤', 700]];
    rows.forEach(([a, b, n, label, y]) => {
      const pa = popIn(t, a), pb = popIn(t, b);
      if (pa <= 0) return;
      let cups = '';
      for (let i = 0; i < n; i++) {
        cups += n > 2 ? P.karak(1770 - (i % 5) * 50 - (i >= 5 ? 25 : 0), y + 70 - (i >= 5 ? 0 : 64), 0.34, { steam: false })
          : P.karak(1740 - i * 100, y + 60, 0.6, { steam: false });
      }
      s += scaleAt(1660, y, pa, pa, cups);
      s += scaleAt(1440, y, pa, pa, line(`M1500 ${y} L1380 ${y} M1410 ${y - 26} L1380 ${y} L1410 ${y + 26}`, 10, C.INK));
      if (pb > 0) s += scaleAt(1130, y, pb, pb, P.txtL(1130, y + 38, n === 10 ? 120 : 110, n === 10 ? C.ORANGE : C.PURPLE, label));
      if (n === 10 && t > b) s += fade(1 - seg(t, b + 0.3, b + 1), P.sparkle(930, y - 80, 1.4, t * 200) + P.sparkle(1330, y + 60, 1, -t * 160));
    });
    // Stiko walks up to the board with his cup, sips on "every cup you drink", holds the cup
    // out to each row, turns to you and flexes on each number, then lets you in on the plan.
    const me = walkAlong(t, [[0, -140], [1.4, 470]], 156 * 1.35);
    const power = t < wt(4, 'يخليك') ? 0 : t < m2 ? 0.5 : t < m3 ? 1 : 2;
    const o = { pose: 'down', turn: 1, walk: me.walk, face: 'confident', inHand: cupIn(t) };
    const sip = span(t, wt(4, 'تشربه') - 0.1, wt(4, 'أقوى') - 0.1);
    if (sip > 0) { o.arms = L.lerpPoseT('down', 'drink', sip, 1); o.face = sip > 0.5 ? 'blink' : 'confident'; }
    for (const r of [r1, r2, r3]) { const p = span(t, r - 0.1, r + 0.55); if (p > 0) { o.arms = L.lerpPoseT('down', 'cupOut', p, 1); o.face = 'lookR'; } }
    const fl = Math.max(...[m1, m2, m3].map((x) => span(t, x - 0.1, x + (x === m3 ? 0.85 : 0.6), 0.15)));
    if (fl > 0) { o.turn = 1 - fl; if (fl > 0.5) { o.pose = 'flex'; delete o.arms; o.face = 'proud'; } }
    const lets = wt(4, 'خلنا'), again = wt(4, 'كوب', 3);
    if (t > lets - 0.1) { o.turn = turnTo(t, lets - 0.1, 1, 0.15); o.pose = 'cupOut'; delete o.arms; o.face = 'wink'; }
    if (t > again - 0.15) { o.arms = L.lerpPoseT('cupOut', 'drink', E.inOut(seg(t, again - 0.15, again + 0.15)), 0.15); o.face = 'blink'; }
    s += P.aura(me.x, G - 300, power, t) + shadow(me.x, G, 150) + stk(me.x, G, 1.35, o);
    return s;
  },

  // Cup 1 (×2): the car door comes off in your hand; you drive on with the AC blowing outside.
  5: (t) => {
    const reach = wt(5, 'تفتح'), off = wt(5, 'والباب'), put = wt(5, 'تحطه'), drive = wt(5, 'وتكمل'), ac = wt(5, 'والمكيف');
    const gy = 930, cs = 1.45;
    let s = B.outdoor('day', 700, [300, 1720]) + B.street(700, 'day');
    const cx = t < drive ? 820 : lerp(820, 1100, E.inOut(seg(t, drive, ac + 0.3)));
    const inCar = t > drive;
    const driver = inCar ? at(80, -138, 0.42, g('scale(-1 1)', L.head('deadpan', 0, 0.8, true))) + `<path d="M50 -96 L110 -96 L116 -40 L46 -40 Z" fill="${C.PURPLE}" stroke="${C.INK}" stroke-width="5"/>` : '';
    const doorOff = t > off;
    let carSvg = P.car(cx, gy, cs, { color: '#3FA7F5', door: doorOff ? 'off' : 'on', driver });
    // On the back seat: the door sticks out of the rear window.
    if (t > put) carSvg += at(cx - 10 * cs, gy - 150 * cs, cs, rotAt(-70, 0, 0, g('translate(-86 60) scale(0.8)', P.doorPiece('#3FA7F5'))));
    s += shadow(cx, gy + 4, 300) + carSvg;
    // Cold air blowing out of the open side, melting into the heat.
    if (t > ac - 0.2) {
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.9 + i / 4) % 1, x0 = cx + 100 * cs, y0 = gy - 70 * cs - i * 30;
        s += fade(1 - p, line(`M${x0} ${y0} q${40 + 160 * p} ${-20} ${80 + 260 * p} ${10 * Math.sin(t * 5 + i)}`, 9, '#5BB8FF'));
      }
      s += fade(0.8, line('M1560 520 Q1574 496 1560 472 Q1546 448 1560 424 M1630 530 Q1644 506 1630 482 Q1616 458 1630 434', 7, '#F2A33A'));
    }
    if (!inCar) {
      const ss = 1.08, top = gy + 10 - 362 * ss;
      const me = walkAlong(t, [[0, 1820], [wt(5, 'تبي'), 1820], [reach - 0.05, 1216], [put - 0.75, 1216], [put - 0.05, 1010]], 156 * ss);
      const door = (x, y) => at(x, y, 1.37, g('translate(-104 98)', P.doorPiece('#3FA7F5')));
      const o = { pose: 'down', turn: -1, walk: me.walk, face: 'confident' };
      const r = E.inOut(seg(t, reach - 0.05, reach + 0.3));
      if (r > 0 && !doorOff) o.arms = L.lerpPoseT('down', 'reach', r, -1);
      if (doorOff && t < put) {
        // The door comes away in your hand; you hold it up and stare at it.
        const lift = E.out(seg(t, off, off + 0.5));
        o.arms = { ...L.poseT('down', -1), R: { s: [35, 114], c: [lerp(-20, 10, lift), lerp(190, 120, lift)], h: [lerp(-126, -110, lift), lerp(206, 60, lift)] } };
        o.inHand = { R: door };
        o.face = 'surprised';
        o.turn = me.walk ? -1 : lerp(-1, -0.5, lift);
      }
      if (t > put) { o.pose = 'shrug'; o.face = 'deadpan'; o.turn = turnTo(t, put + 0.2, -1, -0.3); }
      s += shadow(me.x, gy + 10, 120) + stk(me.x, gy + 10, ss, o);
    }
    return camC(1.08, 1000, 560, s) + cupBadge(t, 1, wt(5, 'أول'));
  },

  // Cup 2 (×4): you come home finishing a karak; Mom, sweeping, turns and tells you to move the sofa.
  // You put the cup down, walk over and lift the sofa with one hand; she sweeps under it,
  // looks up at you... close-up: "since when do you work out?"
  6: (t) => {
    const s1 = 1.12, top = G - 362 * s1;
    const momTurn = wt(6, 'وأمك'), momL1 = inside(t, wt(6, 'شيل'), we(6, 'تحتها')), momL2 = t > wt(6, 'من');
    const drink0 = wt(6, 'شربت'), drink1 = wt(6, 'الطريق');
    const put = 6.0, placed = 6.35, aside = wt(6, 'أربع') - 0.05;
    const walk2 = 7.45, reach0 = 8.15, lift0 = 8.5, lift1 = 9.15, looks = 9.6, close = wt(6, 'من') - 0.1;
    const shot = t < 4.3 ? 'wide' : t < walk2 ? 'mid' : t < close ? 'wide' : 'close';
    let back = homeRoom();
    // The cup, once you put it down on the side table.
    if (t > placed) back += P.karak(1612, G - 182, 0.5, { steam: false, empty: true });
    // You.
    const me = walkAlong(t, [[0, 1900], [1.45, 1470], [walk2, 1470], [reach0, 1250]], 156 * s1);
    let turn = -1;
    if (t > put) turn = t < placed + 0.15 ? turnTo(t, put, -1, 1, 0.25) : turnTo(t, placed + 0.15, 1, -0.25, 0.3);
    if (t > walk2 - 0.15) turn = turnTo(t, walk2 - 0.15, -0.25, -1, 0.2);
    const o = { pose: 'down', turn, walk: me.walk, face: 'confident', mute: momL1 || momL2, inHand: t < placed ? cupIn(t, { steam: false }) : {} };
    const dr = E.inOut(seg(t, drink0, drink0 + 0.3)) * (1 - E.inOut(seg(t, drink1, drink1 + 0.3)));
    if (dr > 0) { o.arms = L.lerpPoseOf(L.SIDE.down, L.SIDE.drink, dr); o.face = 'blink'; o.headRot = -7 * dr; }
    if (t > put && t < placed + 0.3) {
      const r = E.inOut(seg(t, put + 0.1, placed)) * (1 - E.inOut(seg(t, placed, placed + 0.3)));
      o.arms = L.lerpPoseOf(L.SIDE.down, L.SIDE.reach, r);
    }
    if (inside(t, aside, walk2 - 0.1)) { o.pose = 'flex'; o.face = 'wink'; }
    // Reach for the sofa, then lift it over your head with one hand.
    const rp = E.inOut(seg(t, reach0, lift0)), lp = E.inOut(seg(t, lift0, lift1));
    if (t > reach0) {
      o.arms = lp > 0 ? L.lerpPoseOf(L.SIDE.reach, L.SIDE.liftOne, lp) : L.lerpPoseOf(L.SIDE.down, L.SIDE.reach, rp);
      o.face = t > lift1 ? 'proud' : 'confident';
    }
    const sofaHome = [900, G - 4];
    let sofaAt = sofaHome, sofaRot = 0;
    if (lp > 0) {
      const h = o.arms.R.h, hx = me.x + h[0] * s1, hy = top + h[1] * s1;
      const grip = [1250 - 126 * s1, top + 206 * s1];   // hand on the armrest, when the lift starts
      const off = [lerp(sofaHome[0] - grip[0], 0, lp), lerp(sofaHome[1] - grip[1], 8, lp)];
      sofaAt = [hx + off[0], hy + off[1]];
      sofaRot = -8 * Math.sin(Math.PI * lp) + (t > lift1 ? wave(t, 0.8, 2) : 0);
    }
    // Mom: sweeping, turns to you, tells you; later sweeps where the sofa was and looks up.
    const mm = walkAlong(t, [[0, 380], [8.9, 380], [looks, 640]], 156 * s1);
    const sweeping = t < momTurn || inside(t, 4.0, 7.6);
    const momT = t < momTurn ? 0.2 : t < 4.0 ? turnTo(t, momTurn, 0.2, 1, 0.3) : t < 7.6 ? 0.2 : 1;
    const momFace = t > looks ? (momL2 ? 'deadpan' : 'lookUp') : t > 7.6 ? 'surprised' : 'confident';
    const broomRot = sweeping ? 12 * Math.sin(2 * Math.PI * 1.5 * t) : momL1 ? -18 * Math.sin(Math.PI * seg(t, wt(6, 'شيل'), we(6, 'تحتها'))) : 0;
    const mom = shadow(mm.x, G, 110) + per(mm.x, G, s1, 'mom', { face: momFace, pose: 'hold', talk: talk(momL1 || momL2), turn: momT, walk: mm.walk }) +
      P.broom(mm.x + 28 * s1, G - 290, 0.82, broomRot);
    const sofa = P.sofa(sofaAt[0], sofaAt[1], 1.15, { rot: sofaRot });
    let world = back + shadow(900, G, 300 * (1 - 0.6 * lp)) + (lp > 0 ? '' : sofa);
    // Dust where the sofa was.
    if (t > lift1) for (let i = 0; i < 5; i++) { const p = ((t - lift1) * 0.6 + i / 5) % 1; world += fade(0.5 * (1 - p), `<circle cx="${700 + i * 90 + 20 * Math.sin(t + i)}" cy="${G - 20 - 120 * p}" r="${10 + 14 * p}" fill="#D8C8B0"/>`); }
    world += mom + shadow(me.x, G, 120) + stk(me.x, G, s1, o) + (lp > 0 ? sofa : '');
    let s;
    if (shot === 'wide') s = camC(1.02, 960, 540, world);
    else if (shot === 'mid') s = camC(1.55 + 0.05 * seg(t, 4.3, walk2), 1480, 610, world);
    else s = camC(2.5 + 0.1 * seg(t, close, 12.3), mm.x + 60, top + 60, blurred(back + shadow(900, G, 120) + sofa, 7) + mom);
    return s + cupBadge(t, 2, wt(6, 'أربع'));
  },

  // Cup 3 (×8): Mom walks over with the pickle jar nobody could open for a year. Close-up: two
  // fingers and the lid flies. Mom cheers, your brother runs in, and you get the medal.
  7: (t) => {
    const give = wt(7, 'تعطيك'), open = wt(7, 'تفتحه'), hero = wt(7, 'ومن');
    const ms = 1.12, sX = 1000, sS = 1.12, top = G - 362 * sS;
    let s = B.kitchen('#F3EDE2', 760);
    for (let i = 0; i < 5; i++) { const p = popIn(t, hero + 0.9 + i * 0.25); if (p > 0) s += scaleAt(1380 + i * 100, 760, p, p, P.jar(1380 + i * 100, 760, 0.42)); }
    // Mom brings the jar over and hands it to you, then waits, hands on her hips.
    const mm = walkAlong(t, [[0, 430], [give - 0.8, 430], [give + 0.1, 640]], 156 * ms);
    const momFace = t > hero ? 'laughing' : t > open + 0.4 ? 'surprised' : 'confident';
    const momPose = t > hero ? 'clap' : t < give + 0.5 ? 'hold' : 'hips';
    s += shadow(mm.x, G, 110) + per(mm.x, G, ms, 'mom', { face: momFace, pose: momPose, turn: 1, walk: mm.walk });
    // You: take the jar, two fingers on the lid; later the medal, turned to you.
    const o = { pose: t > give + 0.3 ? 'hold' : 'down', turn: -1, face: 'confident' };
    const tw = span(t, open - 0.25, open + 0.45, 0.15);
    if (tw > 0) { o.arms = { ...L.poseT('hold', -1), R: { s: [35, 114], c: [lerp(10, -20, tw), lerp(196, -10, tw)], h: [lerp(-74, -86, tw), lerp(164, 70, tw)], kind: 'point' } }; o.face = 'determined'; }
    if (t > hero) { o.pose = 'wave'; o.front = P.medal(0, 92, 0.75); o.turn = turnTo(t, hero, -1, -0.25); o.face = 'proud'; }
    s += shadow(sX, G, 120) + stk(sX, G, sS, o);
    // The jar: in Mom's hands, then yours, then on the counter.
    const pass = E.inOut(seg(t, give + 0.05, give + 0.6));
    const jx = t > hero ? sX - 300 : lerp(mm.x, sX - 83 * sS, pass);
    const jy = t > hero ? 760 : lerp(G - 362 * ms + 176 * ms, top + 157 * sS, pass) + 62;
    const opened = t > open + 0.35;
    if (t > give - 0.8) {
      s += P.jar(jx, jy, 0.62, { lid: !opened });
      if (!opened && t < open) s += line(`M${jx - 44} ${jy - 146} q22 -22 44 0 q22 -22 44 0`, 3, '#999');
    }
    if (opened && t < hero + 1) { const p = seg(t, open + 0.35, open + 1.3); s += P.jarLid(jx - 160 * p, jy - 110 - 420 * p + 520 * p * p, 0.62, -720 * p); }
    // Your little brother runs in, cheering.
    if (t > hero) {
      const kd = walkAlong(t, [[hero, 2020], [hero + 0.8, 1330]], 156 * 0.72);
      s += shadow(kd.x, G, 80) + per(kd.x, G + (kd.walk ? 0 : bounce(t, 2.5, 12)), 0.72, 'kid', { face: 'laughing', pose: 'cheer', turn: -1, walk: kd.walk });
    }
    // Close-up on the jar for the two fingers.
    if (inside(t, open - 0.35, hero)) s = camC(2.3, sX - 100, top + 120, s);
    return s + cupBadge(t, 3, wt(7, 'ثمان'));
  },

  // Cup 4 (×16): you go out into the neighborhood; your friend walks up and shakes your hand...
  // close-up: he screams. Since then he stands across the street and greets you on WhatsApp.
  8: (t) => {
    const out = wt(8, 'تطلع'), shakeAt = wt(8, 'يسلّم'), yell = wt(8, 'ويصرخ'), later = wt(8, 'ومن');
    const ps = 1.12, top = G - 362 * ps;
    let s = B.outdoor('day', 740, [260, 1700]) + B.street(740, 'day');
    if (t < later) {
      // You: sipping cup four at your door, then out into the street.
      const me = walkAlong(t, [[0, 330], [out, 330], [shakeAt - 0.2, 760]], 156 * ps);
      const fr = walkAlong(t, [[0, 2080], [1.9, 2080], [shakeAt - 0.15, 1082]], 156 * ps);
      s += `<rect x="150" y="430" width="200" height="${G - 430}" fill="#B47740" stroke="${C.INK}" stroke-width="8"/><circle cx="320" cy="${(G + 430) / 2}" r="9" fill="${C.SUN}" stroke="${C.INK}" stroke-width="4"/>`;
      const hurt = t > yell;
      const shaking = inside(t, shakeAt, yell) ? 12 * Math.sin(t * 22) : 0;
      const fOver = hurt ? {} : t > shakeAt - 0.4 ? { R: { s: [50, 114], c: [120, 160 + shaking / 2], h: [176, 130 + shaking] } } : {};
      const fo = { face: hurt ? 'surprised' : 'laughing', pose: hurt ? 'scream' : t > shakeAt - 0.4 ? 'offer' : 'down', flip: true, turn: hurt ? 0 : -1, walk: fr.walk, over: fOver };
      s += shadow(fr.x, G, 110) + per(fr.x + (hurt ? wave(t, 9, 8) : 0), G + (hurt ? bounce(t, 3, 40) : 0), ps, 'friend', fo);
      if (hurt) s += P.exclaim(fr.x + 40, 330, 1) + line(`M${fr.x - 180} 400 L${fr.x - 240} 360 M${fr.x - 190} 480 L${fr.x - 260} 480 M${fr.x + 200} 400 L${fr.x + 260} 360`, 8);
      const o = { pose: 'down', turn: me.x < 400 && t < out ? 0.4 : 1, walk: me.walk, face: 'confident', inHand: t < out ? cupIn(t) : {} };
      if (t < out - 0.2) { const sp = span(t, 0.9, out - 0.6); if (sp > 0) { o.arms = L.lerpPoseT('down', 'drink', sp, 0.4); o.face = 'blink'; } }
      const hand = span(t, shakeAt - 0.4, yell + 0.1, 0.3);
      if (hand > 0) o.arms = { ...L.poseT('down', 1), R: { s: [35, 114], c: [-10, lerp(174, 150, hand)], h: [lerp(16, -112, hand), lerp(230, 128 + shaking, hand)] } };
      if (hurt) o.face = 'worried';
      s += shadow(me.x, G, 120) + stk(me.x, G, ps, o);
      // Close-up on the scream.
      if (hurt) s = camC(2.2, fr.x - 60, top + 60, s);
    } else {
      // Later: across the street from each other, both on their phones.
      const p = popIn(t, wt(8, 'بالواتساب'));
      s += shadow(430, G, 110) + per(430, G, ps, 'friend', { face: 'confident', pose: 'phone', turn: 1 });
      s += shadow(1490, G, 120) + stk(1490, G, ps, { pose: 'phone', turn: -1, face: t > wt(8, 'بالواتساب') + 0.5 ? 'deadpan' : 'lookL', inHand: { R: (x, y) => P.phone(x - 4, y - 24, 0.5) } });
      if (p > 0) s += scaleAt(1240, 330, p, p, P.chatWave(1240, 330, 1.2));
    }
    return s + cupBadge(t, 4, wt(8, 'ستعش'));
  },

  // Cup 5 (×32): the kids are playing football; you run in and kick... the ball flies over the
  // houses and disappears into the sky. Nobody has found it since.
  9: (t) => {
    const play = wt(9, 'تلعبون'), kick = wt(9, 'تشوت'), gone = wt(9, 'وتختفي'), nobody = wt(9, 'للحين');
    let s = `<rect y="-700" width="${W}" height="700" fill="${B.SKY.day[0]}"/>` + B.outdoor('day', 740, [200, 1760]) + B.street(740, 'day');
    // The kids: playing, then watching the ball go, then searching for it.
    const kids = [[360, 'kid', 0.72], [600, 'guy', 0.82], [840, 'kid', 0.7]];
    kids.forEach(([x0, type, k], i) => {
      let x = x0, walk = null, turn = 1, face = 'laughing', pose = 'cheer';
      if (t < kick + 0.2) { x = x0 + 50 * Math.sin(t * 1.4 + i * 2); walk = t * 1.8 + i * 0.3; turn = Math.cos(t * 1.4 + i * 2) > 0 ? 1 : -1; pose = 'down'; }
      else if (t < nobody) { face = 'surprised'; pose = 'down'; turn = -0.6; }
      else { face = 'worried'; pose = i === 1 ? 'scratch' : 'down'; const dir = i === 1 ? 0 : i === 0 ? -1 : 1; x = x0 + dir * 140 * seg(t, nobody, nobody + 1.2); walk = dir && t < nobody + 1.2 ? (t - nobody) * 2.2 : null; turn = dir || -0.3; }
      s += shadow(x, G, 80) + per(x, G, k, type, { face: t > kick + 0.2 && t < nobody ? 'lookUp' : face, pose, turn, walk, top: '#7B4AE2', pants: '#2A2F4F' });
    });
    // You jog over to the ball and kick it.
    const me = walkAlong(t, [[0, 1720], [play - 0.2, 1720], [kick - 0.2, 1330]], 156 * 1.12);
    const o = { pose: me.walk ? 'run' : 'down', turn: -1, walk: me.walk ? { ph: me.walk.ph, amp: 1.25 * me.walk.amp } : null, lean: me.walk ? 6 : 0, face: 'determined' };
    const k1 = E.inOut(seg(t, kick - 0.2, kick)), k2 = E.out(seg(t, kick, kick + 0.15)), k3 = E.inOut(seg(t, kick + 0.35, kick + 0.7));
    if (t > kick - 0.2 && k3 < 1) { o.walk = { ph: 0.25, amp: (lerp(0, -1.1, k1) + 2.9 * k2) * (1 - k3) }; o.lean = -6 * k2 * (1 - k3); o.pose = 'shrug'; }
    if (t > kick + 0.3) { o.face = t < nobody ? 'surprised' : 'deadpan'; o.turn = t < nobody ? -0.6 : turnTo(t, nobody, -0.6, -0.2); }
    if (t > kick + 0.6) o.pose = t < nobody ? 'down' : 'shrug';
    s += shadow(me.x, G, 120) + stk(me.x, G, 1.12, o);
    // The ball: passed between the kids, rolled to you, then a long arc over the houses.
    const p = seg(t, kick + 0.05, gone + 0.4);
    let bx, by;
    if (t < play) { bx = 600 + 240 * Math.sin(t * 1.2); by = G - 30 - 60 * Math.abs(Math.sin(t * 4)); }
    else if (t < kick + 0.05) { const q = E.out(seg(t, play, kick - 0.3)); bx = lerp(600 + 240 * Math.sin(play * 1.2), me.x - 120, q); by = G - 30; }
    else { bx = lerp(me.x - 120, 640, p); by = lerp(G - 30, -120, E.out(p)); }
    const bs = t < kick ? 1.0 : lerp(1.0, 0.45, p);
    if (p < 1) s += P.ball(bx, by, bs, t * 900) + (p > 0 && p < 0.5 ? line(`M${bx + 70} ${by + 40} L${bx + 180} ${by + 90}`, 7, '#fff') : '');
    else s += P.sparkle(640, -120 + 10 * Math.sin(t * 3), 0.6 + 0.3 * Math.abs(Math.sin(t * 6)), t * 120);
    if (inside(t, kick, kick + 0.4)) s += P.speedLines(me.x - 60, G - 40, 0.6, 1);
    // The camera follows the ball up, then comes back down for "nobody has found it".
    const camUp = E.inOut(seg(t, kick + 0.3, gone)) * (1 - E.inOut(seg(t, nobody - 0.2, nobody + 0.5)));
    return K.cam(1, 960, lerp(540, 300, camUp), s) + cupBadge(t, 5, wt(9, 'اثنين'));
  },

  // Cup 6 (×64): you open a juice can and it explodes on your little brother. You walk over to
  // say sorry and hug him gently... too gently.
  10: (t) => {
    const opn = wt(10, 'تفتح'), boom = wt(10, 'وتنفجر'), sorry = wt(10, 'تبي'), hugAt = wt(10, 'فتضمه'), squeeze = wt(10, 'بشويش', 2);
    const ss = 1.15, ks = 0.8, kx = 720, top = G - 362 * ss;
    let s = B.room('#E6EEF3', 760, true) + P.sofa(1540, 780, 0.75, { color: '#FF9A87' });
    const sq = t > squeeze;
    const kidFace = sq ? 'crossEyed' : t > boom + 0.2 ? 'deadpan' : 'confident';
    const headY = G - 362 * ks;
    let kid = per(kx, G, ks, 'kid', { face: kidFace, pose: 'down', turn: sq ? 0 : 1 });
    if (t > boom + 0.2) kid += [[-30, 0], [10, 20], [36, -10], [-10, 40]].map(([dx, dy], i) => `<ellipse cx="${kx + dx}" cy="${headY + dy + 24 * ((t * 0.6 + i * 0.3) % 1)}" rx="10" ry="15" fill="${C.ORANGE}" stroke="${C.INK}" stroke-width="3"/>`).join('') +
      `<path d="M${kx - 66} ${headY - 54} Q${kx} ${headY - 88} ${kx + 66} ${headY - 54} L${kx + 56} ${headY - 20} Q${kx} ${headY - 44} ${kx - 56} ${headY - 20} Z" fill="${C.ORANGE}" opacity="0.85"/>`;
    if (sq) kid = scaleAt(kx, G, 0.86 + 0.03 * Math.sin(t * 20), 1.05, kid) + P.sparkle(kx - 100, headY - 60, 0.5, t * 300) + P.sparkle(kx + 90, headY - 100, 0.4, -t * 300);
    s += shadow(kx, G, 80) + kid;
    // You: facing him with the can, then walk over and hug.
    const me = walkAlong(t, [[0, 1100], [sorry + 0.2, 1100], [hugAt, 880]], 156 * ss);
    const o = { pose: 'hold', turn: -1, walk: me.walk, face: 'confident', inHand: t < boom ? { R: (x, y) => P.juiceCan(x - 10, y + 40, 0.8) } : {} };
    if (inside(t, boom, boom + 0.25)) o.face = 'surprised';
    if (t > boom && t < hugAt) { o.pose = me.walk ? 'down' : 'shrug'; o.face = 'worried'; }
    if (t > hugAt) { o.pose = 'hug'; o.face = sq ? 'blink' : 'confident'; }
    s += shadow(me.x, G, 120) + stk(me.x, G, ss, o);
    if (inside(t, boom, boom + 0.8)) {
      const q = seg(t, boom, boom + 0.25);
      s += P.splash(lerp(me.x - 95 * ss, kx + 20, q), lerp(top + 160 * ss, headY, q), 0.9, seg(t, boom, boom + 0.5));
    }
    if (inside(t, opn, opn + 0.4)) s += line(`M${me.x - 120} 620 L${me.x - 150} 590 M${me.x - 80} 610 L${me.x - 70} 570`, 6);
    // In close for the squeeze.
    const zin = E.inOut(seg(t, hugAt + 0.3, squeeze));
    return shaken(t, boom, 0.35, 12, camC(1.1 + 0.6 * zin, lerp(960, 800, zin), lerp(560, 620, zin), s)) + cupBadge(t, 6, wt(10, 'كوب'));
  },
};

module.exports = { SCENES, homeRoom };
