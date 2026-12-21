// Scenes 11 to 20: cups 7 to 10, fame, the night queue, the scientists, the price of power,
// grandma, and the morning the power is gone.
const { GROUND, camC, L, P, B, K, T, C, g, line, W, H, person, stk, per, talk, inside, cupBadge, shaken, popIn, withCup, ar, span, walkAlong, turnTo, blurred, cupIn } = require('./kit');
const { homeRoom } = require('./scenes-a');
const { seg, lerp, E, wave, bounce, at, scaleAt, rotAt, fade, shadow } = K;
const { wt, we } = T;
const G = GROUND;
const S = `stroke="${C.INK}" stroke-linecap="round" stroke-linejoin="round"`;

// ---------- local backgrounds and props ----------
function gym() {
  let s = `<rect width="${W}" height="760" fill="#DCE6EF"/><rect y="760" width="${W}" height="${H - 760}" fill="#5E6670"/>` + line(`M0 760 L${W} 760`, 7);
  s += `<rect x="1180" y="150" width="560" height="420" rx="12" fill="#CFE9F7" ${S} stroke-width="8"/>` + line('M1260 200 L1320 160 M1300 260 L1420 180', 8, '#fff');
  s += `<rect x="160" y="170" width="300" height="200" rx="14" fill="${C.ORANGE}" ${S} stroke-width="7"/>` + P.barbell(310, 270, 0.4, 0, 2);
  // Rack of plates on the right.
  s += line('M1500 760 L1500 600 M1800 760 L1800 600 M1490 640 L1810 640', 12);
  for (let i = 0; i < 4; i++) s += `<rect x="${1530 + i * 66}" y="${520 + i * 12}" width="44" height="${120 - i * 24}" rx="10" fill="${C.INK}"/>`;
  return s;
}
// Low dinner table with a cloth hanging to the floor (hides the legs of people behind it).
const sufraTable = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`,
  `<path d="M-340 -150 L340 -150 L360 0 L-360 0 Z" fill="#C0392B" ${S} stroke-width="8"/>` + line('M-330 -110 L330 -110 M-340 -60 L340 -60', 8, C.SUN) +
  `<ellipse cx="0" cy="-150" rx="360" ry="40" fill="#E25A4A" ${S} stroke-width="8"/>` +
  `<ellipse cx="0" cy="-168" rx="170" ry="40" fill="#E0E0E0" ${S} stroke-width="6"/><path d="M-130 -172 Q0 -260 130 -172 Z" fill="#F2C14E" ${S} stroke-width="6"/>` +
  `<ellipse cx="0" cy="-214" rx="54" ry="30" fill="#C98B55" ${S} stroke-width="5"/>` +
  `<ellipse cx="-260" cy="-150" rx="44" ry="14" fill="#fff" ${S} stroke-width="5"/><ellipse cx="260" cy="-150" rx="44" ry="14" fill="#fff" ${S} stroke-width="5"/>`);
function lab() {
  let s = `<rect width="${W}" height="${H}" fill="#EAF4FB"/><rect y="780" width="${W}" height="${H - 780}" fill="#C9D6E2"/>` + line(`M0 780 L${W} 780`, 7);
  for (const y of [260, 430]) { s += `<rect x="1180" y="${y}" width="620" height="18" rx="6" fill="#8FA3B5" ${S} stroke-width="5"/>`; for (let i = 0; i < 5; i++) s += P.flask(1240 + i * 120, y, 0.7, ['#7FE0A0', '#FFB8A3', '#9FD8FF', C.SUN, '#C9A4FF'][i]); }
  return s;
}
const priceTag = (x, y, s = 1, rot = 0) => g(`translate(${x} ${y}) rotate(${rot}) scale(${s})`,
  line('M0 -150 L0 -80', 5) + `<path d="M-90 -80 L90 -80 L90 120 L0 180 L-90 120 Z" fill="${C.ORANGE}" ${S} stroke-width="8"/>` +
  `<circle cx="0" cy="-40" r="16" fill="#fff" ${S} stroke-width="6"/>` + P.question(0, 120, 0.8, '#fff'));
const bowl = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`,
  `<path d="M-120 -40 Q-110 60 0 70 Q110 60 120 -40 Z" fill="#fff" ${S} stroke-width="8"/><ellipse cx="0" cy="-40" rx="120" ry="26" fill="#F2C14E" ${S} stroke-width="7"/>`);
const panel = (cx, w, h, body, a = 1, id = 'p') => `<g opacity="${a}"><defs><clipPath id="${id}"><rect x="${cx - w / 2}" y="${(H - h) / 2 - 40}" width="${w}" height="${h}" rx="30"/></clipPath></defs>` +
  `<rect x="${cx - w / 2}" y="${(H - h) / 2 - 40}" width="${w}" height="${h}" rx="30" fill="#fff"/><g clip-path="url(#${id})">${body}</g>` +
  `<rect x="${cx - w / 2}" y="${(H - h) / 2 - 40}" width="${w}" height="${h}" rx="30" fill="none" ${S} stroke-width="9"/></g>`;
// Stiko lying down asleep (on his back, head to the left), center at (x, y).
const lying = (x, y, s, face = 'blink') => at(x, y, s, rotAt(-90, 0, 140, L.stiko({ pose: 'down', face, mute: true })));

// ---------- helpers for people moving in the world ----------
// Where Stiko's hand is in the world: x and gy his feet, s his scale, arm one arm of his pose, turn his facing.
const handAt = (x, gy, s, arm, turn) => [x + (turn > 0 ? -arm.h[0] : arm.h[0]) * s, gy - 362 * s + arm.h[1] * s];
// Where the cup sits when that hand holds it (as cupIn draws it).
const cupAt = (hx, hy, s, turn) => [hx + (turn > 0 ? -6 : 6) * s, hy + 34 * s];
// Something thrown from a to b along an arc of height h, between t0 and t0 + d: [x, y, p], or null when not flying.
const arc = (t, t0, d, a, b, h) => {
  const p = seg(t, t0, t0 + d);
  if (t < t0 || p >= 1) return null;
  return [lerp(a[0], b[0], p), lerp(a[1], b[1], p) - h * 4 * p * (1 - p), p];
};
// Rubbish bin, origin at the bottom center.
const bin = (x, y, s = 1) => g(`translate(${x} ${y}) scale(${s})`,
  `<path d="M-60 -150 L60 -150 L50 0 L-50 0 Z" fill="#8FA3B5" ${S} stroke-width="7"/><rect x="-70" y="-166" width="140" height="22" rx="8" fill="#6F8396" ${S} stroke-width="6"/>` +
  line('M-24 -120 L-20 -24 M0 -120 L0 -24 M24 -120 L20 -24', 5, '#6F8396'));
// A thought cloud with something inside, centered at (x, y).
const thought = (x, y, s, body) => g(`translate(${x} ${y}) scale(${s})`,
  `<path d="M-150 30 Q-190 -40 -120 -70 Q-100 -140 -20 -120 Q40 -170 100 -110 Q180 -110 170 -30 Q210 40 130 70 Q60 110 -30 80 Q-130 110 -150 30 Z" fill="#fff" ${S} stroke-width="8"/>` +
  `<circle cx="-120" cy="120" r="22" fill="#fff" ${S} stroke-width="6"/><circle cx="-160" cy="170" r="13" fill="#fff" ${S} stroke-width="5"/>` + body);
// A reporter's microphone held out in the hand of the 'offer' pose (in the person's own units).
const repMic = (color) => P.mic(176, 150, 0.85, 62, color);

const SCENES = {
  // Cup 7 (×128): you finish the cup at the gym door and toss it in the bin, walk to the heaviest bar
  // and lift it with one hand. The coach looks at you, at the bar... "the bar must be broken."
  11: (t) => {
    const s1 = 1.12;
    const go = 3.75, arrive = 5.45, grip0 = 5.7, grip1 = 6.35, lift = wt(11, 'بيد') - 0.05, lifted = lift + 0.55;
    const coachLook = wt(11, 'والمدرب'), look1 = wt(11, 'يطالعك'), look2 = wt(11, 'ويطالع'), says = wt(11, 'ويقول');
    const close = says - 0.15, release = 1.75, aside0 = 2.3, aside1 = 3.5;
    const shot = t < go - 0.05 ? 'mid' : t < close ? 'wide' : 'close';
    let back = gym() + bin(640, G, 0.9);
    const me = walkAlong(t, [[0, 420], [go, 420], [arrive, 1080]], 156 * s1);
    let turn = 1;
    if (t > aside0) turn = t < aside1 ? turnTo(t, aside0, 1, 0.2, 0.25) : turnTo(t, aside1, 0.2, 1, 0.2);
    if (t > arrive - 0.1) turn = turnTo(t, arrive - 0.1, 1, 0.25, 0.3);
    const o = { pose: 'down', turn, walk: me.walk, face: 'confident', mute: t > says };
    // Drink, then toss the empty cup into the bin.
    if (t < release) o.inHand = cupIn(t, { steam: false, empty: t > 1.2 });
    if (t < 1.5) { const d = E.inOut(seg(t, 0.45, 0.75)); o.arms = L.lerpPoseT('down', 'drink', d, turn); if (d > 0.5) { o.face = 'blink'; o.headRot = -7 * d; } }
    else if (t < 1.8) o.arms = L.lerpPoseOf(L.poseT('drink', turn), L.poseT('cupOut', turn), E.inOut(seg(t, 1.5, 1.78)));
    else if (t < 2.2) o.arms = L.lerpPoseT('cupOut', 'down', E.inOut(seg(t, 1.8, 2.1)), turn);
    if (inside(t, aside0, aside1 + 0.1)) { o.pose = 'flex'; o.face = 'wink'; }
    // Grip the bar, then up it goes in one hand.
    const bp = L.poseT('down', turn), grip = { R: { s: bp.R.s, c: [40, 190], h: [0, 238] }, L: bp.L };
    const gp = E.inOut(seg(t, grip0, grip1)), lp = E.inOut(seg(t, lift, lifted));
    if (t > grip0) {
      o.arms = lp > 0 ? L.lerpPoseOf(grip, L.poseT('liftOne', turn), lp) : L.lerpPoseOf(bp, grip, gp);
      o.face = t > lifted ? 'confident' : 'determined';
    }
    let bar = [1080, G - 150], barRot = 0;
    if (t > grip1) {
      const [hx, hy] = handAt(me.x, G, s1, o.arms.R, turn);
      bar = [hx, hy - 8];
      barRot = -6 * Math.sin(Math.PI * lp) + (t > lifted ? wave(t, 0.9, 2) : 0);
    }
    const cupFly = arc(t, release, 0.5, cupAt(...handAt(420, G, s1, L.poseT('cupOut', 1).R, 1), s1, 1), [640, G - 140], 110);
    // The coach: watching the window, turns to you, looks up at the bar, then has the answer.
    const cx = 1590, cTurn = t < coachLook ? 0.8 : turnTo(t, coachLook, 0.8, -1, 0.3);
    let cf = 'confident', cp = 'hips';
    if (t > look1) cf = 'deadpan';
    if (t > look2) cf = 'lookUp';
    if (t > says) { cf = 'deadpan'; cp = 'point'; }
    const coach = shadow(cx, G, 120) + per(cx, G, s1, 'coach', { face: cf, pose: cp, turn: cTurn, flip: true, talk: talk(t > says) });
    const me_ = shadow(me.x, G, 120) + (o.pose === 'flex' ? P.aura(me.x, G - 280, 0.8, t) : '') + stk(me.x, G, s1, o);
    const world = back + (cupFly ? P.karak(cupFly[0], cupFly[1], 0.5 * s1, { steam: false, empty: true, rot: 400 * cupFly[2] }) : '') +
      me_ + shadow(1080, G, 300 * (1 - 0.5 * lp)) + P.barbell(bar[0], bar[1] + (t > lifted ? wave(t, 1, 3) : 0), 1.0, barRot) + coach;
    let s;
    if (shot === 'mid') s = camC(1.45, 560, 600, world);
    else if (shot === 'wide') s = camC(1.04, 960, 560, world);
    else s = camC(2.4 + 0.08 * seg(t, close, 13), cx - 60, G - 362 * s1 + 70, blurred(back + me_ + P.barbell(bar[0], bar[1], 1.0, barRot), 7) + coach);
    return s + cupBadge(t, 7, wt(11, 'مية'));
  },

  // Cup 8 (×256): walking home with the cup, you want a shortcut... one small hop, and you land
  // on the neighbors' roof in the middle of their dinner. Um Fahad: "help yourself!"
  12: (t) => {
    const s1 = 1.12;
    const jump = wt(12, 'فتنط'), land = wt(12, 'وتلقى'), umf = wt(12, 'وأم'), says = wt(12, 'تقول');
    if (t < land) {
      let s = B.outdoor('day', 740, [260, 1700]) + B.street(740, 'day');
      const me = walkAlong(t, [[0, 1700], [2.15, 1080]], 156 * s1);
      const launch = jump + 0.42, fly = E.out(seg(t, launch, land));
      const x = me.x - 320 * fly, y = G - 1500 * fly;
      const o = { pose: 'down', turn: -1, walk: me.walk, face: 'confident', inHand: cupIn(t, { steam: false }) };
      const d = span(t, 0.3, 1.25, 0.3);
      if (d > 0) { o.arms = L.lerpPoseT('down', 'drink', d, -1); if (d > 0.5) o.face = 'blink'; }
      if (inside(t, 1.5, jump)) { o.face = 'lookUp'; o.turn = turnTo(t, 1.5, -1, -0.7, 0.3); o.headRot = -6; }
      if (t > jump - 0.05) { o.face = 'determined'; o.turn = turnTo(t, jump - 0.05, -0.7, -1, 0.15); }
      if (t > launch) { o.arms = L.poseT('armsUp', -1); o.face = 'surprised'; }
      const crouch = t < launch ? E.inOut(seg(t, jump, launch)) : 0;
      let me_ = stk(x, y, s1, o);
      if (crouch > 0) me_ = scaleAt(x, G, 1 + 0.05 * crouch, 1 - 0.1 * crouch, me_);
      s += shadow(me.x, G, 120 * (1 - fly)) + me_;
      if (fly > 0 && fly < 0.7) s += line(`M${x - 80} ${y + 60} L${x - 40} ${y + 300} M${x} ${y + 80} L${x + 40} ${y + 360} M${x + 80} ${y + 60} L${x + 120} ${y + 300}`, 8, '#fff');
      if (inside(t, launch, launch + 0.5)) s += `<ellipse cx="${me.x}" cy="${G}" rx="${220 * seg(t, launch, launch + 0.5)}" ry="30" fill="none" stroke="#fff" stroke-width="10" opacity="${1 - seg(t, launch, launch + 0.5)}"/>`;
      return s + cupBadge(t, 8, wt(12, 'كوب'));
    }
    // On the neighbors' roof: the family at dinner turns to you, frozen. Um Fahad offers you a plate.
    const p = seg(t, land, land + 0.35), seen = land + 0.3;
    const back = B.sky('day') + B.roof(700, 'day');
    const offer = t > umf - 0.2;
    const tf = (from) => (t < seen ? from : turnTo(t, seen, from, 1, 0.25));
    const family = shadow(760, G, 420) +
      per(430, G - 60, 1.0, 'abuFahad', { face: t < seen ? 'laughing' : 'surprised', turn: tf(0.5) }) +
      per(660, G - 60, 0.72, 'kid', { face: t < seen ? 'confident' : 'surprised', turn: tf(-0.4) }) +
      per(900, G - 60, 1.0, 'umFahad', { face: offer ? 'laughing' : t < seen ? 'confident' : 'surprised', pose: offer ? 'offer' : 'down', turn: tf(-0.5), talk: talk(t > says) });
    let front = sufraTable(660, G, 1.0);
    if (offer) front += P.plate(900 + 176, G - 60 - 362 + 130, 0.9, 'rice');
    const ly = lerp(-500, G, E.in(p));
    const o = { pose: 'down', turn: -1, face: offer ? 'blink' : 'surprised', mute: t > says, inHand: cupIn(t, { steam: false }) };
    if (p < 1) o.arms = L.poseT('armsUp', -1);
    else o.arms = L.lerpPoseT('armsUp', 'down', E.inOut(seg(t, land + 0.35, land + 0.7)), -1);
    if (t > says + 0.3) { o.arms = L.lerpPoseT('down', 'cheers', E.inOut(seg(t, says + 0.3, says + 0.6)), -1); }
    let me_ = shadow(1450, G, 130 * p) + stk(1450, ly, 1.12, o);
    const sq = seg(t, land + 0.35, land + 0.6);
    if (sq > 0 && sq < 1) me_ = scaleAt(1450, G, 1 + 0.06 * Math.sin(Math.PI * sq), 1 - 0.1 * Math.sin(Math.PI * sq), me_);
    if (inside(t, land + 0.35, land + 0.9)) me_ += `<ellipse cx="1450" cy="${G}" rx="${260 * seg(t, land + 0.35, land + 0.9)}" ry="36" fill="none" stroke="${C.SAND}" stroke-width="12"/>`;
    let s;
    if (t < umf - 0.1) s = shaken(t, land + 0.35, 0.35, 14, back + family + front + me_);
    else s = camC(2.1, 960, G - 60 - 362 + 130, blurred(back, 7) + family + front);
    return s + cupBadge(t, 8, 0);
  },

  // Cup 9 (×512): Abu Fahad's car is stuck in the sand. You set your cup on its roof, lift the car,
  // carry it to the road, take your cup back. He offers dates... "No. Give me karak."
  13: (t) => {
    const s1 = 1.05, cs = 1.6, top = G - 362 * s1;
    const liftAt = wt(13, 'تشيلها'), dates = wt(13, 'ويعطيك'), say = wt(13, 'وأنت'), no = wt(13, 'لا'), give = wt(13, 'عطني');
    const putCup = 3.15, under = 3.55, up1 = liftAt + 0.4, carry1 = 5.6, down1 = 5.95, take0 = 6.05, take1 = 6.45, walkBack = 7.0;
    let back = B.sky('day') + B.towers(640, 'day') + B.sand(760) + `<path d="M1180 ${G - 90} L${W} ${G - 90} L${W} ${H} L1080 ${H} Z" fill="#6E7682" ${S} stroke-width="6"/>` + line(`M1300 ${G - 10} L1460 ${G - 10} M1620 ${G - 10} L1780 ${G - 10}`, 12, '#F4F1EA');
    const me = walkAlong(t, [[0, 1400], [1.45, 1400], [2.85, 845], [3.2, 845], [under, 700], [up1, 700], [carry1, 1560], [take0 - 0.05, 1560], [take0 + 0.25, 1480], [take1 + 0.1, 1480], [walkBack, 1330]], 156 * s1);
    let turn = -1;
    if (t > up1) turn = turnTo(t, up1, -1, 1, 0.25);
    if (t > take1 + 0.05) turn = turnTo(t, take1 + 0.05, 1, -1, 0.3);
    const o = { pose: 'down', turn, walk: me.walk, face: 'confident', mute: t > dates && t < say };
    const hasCup = t < putCup || t > take1 - 0.15;
    if (hasCup) o.inHand = cupIn(t, { steam: false, empty: t > 1.3 });
    const d = span(t, 0.3, 1.2, 0.3);
    if (d > 0) { o.arms = L.lerpPoseT('down', 'drink', d, -1); if (d > 0.5) o.face = 'blink'; }
    // Put the cup on the car roof, then lift the car with both hands.
    const PUT = { R: { s: [35, 114], c: [-30, 120], h: [-122, 41] }, L: L.SIDE.down.L };
    const pc = span(t, 2.85, putCup, 0.28);
    if (pc > 0 && t < under) o.arms = L.lerpPoseOf(L.SIDE.down, PUT, pc);
    const up = E.inOut(seg(t, liftAt, up1)), down = E.inOut(seg(t, carry1, down1));
    const held = t > liftAt && down < 1;
    if (t > under) { o.arms = L.lerpPoseT('down', 'liftTwo', E.inOut(seg(t, under, liftAt)) * (1 - down), turn); o.face = t < up1 ? 'determined' : 'confident'; }
    const TAKE = { R: { s: [35, 114], c: [-20, 60], h: [-143, 13] }, L: L.SIDE.down.L };
    const tk = span(t, take0 + 0.2, take1 - 0.1, 0.2);
    if (tk > 0) o.arms = L.lerpPoseOf(L.SIDE.down, TAKE, tk);
    if (inside(t, no, give)) o.headRot = wave(t, 4, 10);
    if (t > give) { o.arms = L.lerpPoseT('down', 'cupOut', E.inOut(seg(t, give, give + 0.3)), -1); o.face = t > give + 0.35 ? 'wink' : 'confident'; }
    // The car: stuck and tilted, then up on your hands, then down on the road.
    const overY = top - 147 + 20 * cs;
    let carX = 700, carY = G - 4, rot = -8;
    if (up > 0) { carY = lerp(G - 4, overY, up); rot = lerp(-8, 0, up); carX = me.x; }
    if (held && up >= 1) carY = overY + (me.walk ? 6 * Math.abs(Math.sin(Math.PI * me.walk.ph * 2)) : 0);
    if (down > 0) { carY = lerp(overY, G - 40, down); carX = 1560; }
    if (t > down1) { carX = 1560; carY = G - 40; rot = 0; }
    const cupOnRoof = t > putCup && t < take1 - 0.15 ? g(`translate(${carX} ${carY}) rotate(${rot}) scale(${cs})`, P.karak(40, -182, 0.5 * s1 / cs, { steam: false, empty: true })) : '';
    const carSvg = P.car(carX, carY, cs, { color: '#F4F4F4', rot }) + cupOnRoof;
    // Abu Fahad pushes in vain, stumbles when the car goes up, then hurries over with dates.
    const af = walkAlong(t, [[0, 250], [5.0, 250], [6.6, 1000]], 156 * 1.08);
    let afFace = 'strain', afPose = 'offerTwo', afX = af.x;
    if (t < liftAt) afX += 6 * Math.sin(t * 9);
    if (t > liftAt) { afFace = 'surprised'; afPose = 'down'; afX += 40 * E.out(seg(t, liftAt, liftAt + 0.3)) * (t < 5.0 ? 1 : 0); }
    if (t > 4.7) { afFace = t > no ? 'surprised' : 'laughing'; afPose = 'offer'; }
    const fahad = shadow(afX, G, 110) + per(afX, G, 1.08, 'abuFahad', { face: afFace, pose: afPose, turn: 1, walk: af.walk }) +
      (t > 4.7 ? P.plate(afX + 176 * 1.08, G - 362 * 1.08 + 130 * 1.08, 0.95, 'dates') : '') + (t < liftAt ? P.strainLines(afX + 60, G - 362 * 1.08, 0.7) : '');
    let s = back;
    if (!held) s += carSvg;
    if (up <= 0) s += `<path d="M330 ${G + 40} Q450 ${G - 70} 600 ${G - 30} Q760 ${G - 80} 940 ${G + 40} Z" fill="${C.SAND}" ${S} stroke-width="6"/>`;
    s += fahad + shadow(me.x, G, 120) + stk(me.x, G, s1, o);
    if (held) s += carSvg;
    s = shaken(t, down1 - 0.05, 0.3, 12, s);
    if (t > say - 0.1) s = camC(1.65, 1165, 610, s);
    return s + cupBadge(t, 9, wt(13, 'كوب'));
  },

  // Cup 10 (×1024): the tenth cup in the kitchen, and the power wakes up. Out in the street a car
  // blocks the road: one finger, and it rolls away. Everyone films.
  14: (t) => {
    const s1 = 1.12, top = G - 362 * s1;
    const see = wt(14, 'تشوف'), push = wt(14, 'بإصبع'), film = wt(14, 'والناس');
    if (t < see - 0.15) {
      // The tenth cup: drink it, set it down with the other nine, and the power rises.
      let back = B.kitchen('#F3EDE2', 760);
      for (let i = 0; i < 9; i++) back += P.karak(330 + i * 82, 760, 0.5, { steam: false, empty: true });
      const put0 = 1.3, put1 = 1.65, rise = 1.85;
      const SET = { R: { s: [35, 114], c: [-20, 172], h: [-131, 153] }, L: L.SIDE.down.L };
      const o = { pose: 'down', turn: -1, face: 'confident' };
      const d = span(t, 0.3, 1.0, 0.3);
      if (d > 0) { o.arms = L.lerpPoseT('down', 'drink', d, -1); if (d > 0.5) { o.face = 'blink'; o.headRot = -7 * d; } }
      const st = span(t, put0, put1, 0.25);
      if (st > 0) o.arms = L.lerpPoseOf(L.SIDE.down, SET, st);
      if (t < put1) o.inHand = cupIn(t, { steam: false, empty: t > 0.8 });
      else back += P.karak(1250 - 137 * s1, 760, 0.5, { steam: false, empty: true });
      if (t > rise) { o.turn = turnTo(t, rise, -1, -0.1, 0.35); o.pose = 'flex'; o.face = 'proud'; }
      const pw = 3 * E.out(seg(t, rise, rise + 0.8));
      let s = back + (pw > 0 ? P.aura(1250, G - 300, pw, t) : '') + shadow(1250, G, 130) + stk(1250, G, s1, o);
      if (t > rise + 0.3) for (let i = 0; i < 4; i++) s += P.sparkle(1000 + i * 170, 260 + (i % 2) * 140, 0.8 + 0.3 * Math.sin(t * 6 + i), t * 150 + i * 40);
      s = camC(1.3 + 0.12 * seg(t, rise, see), 1150, 560, s);
      return shaken(t, rise, 0.35, 10, s) + cupBadge(t, 10, wt(14, 'كوب'));
    }
    let back = B.outdoor('day', 700, [200, 1720]) + B.street(700, 'day');
    const t0 = see - 0.15, stop = push + 0.25;
    // People walking on the far sidewalk, who stop and turn when the car moves, then film.
    const crowd = [['man', 240, 1, 0], ['guy', 520, -1, 0], ['mom', 700, 1, 1], ['man', 1380, -1, 2], ['kid', 1600, 1, 0], ['guy', 1800, -1, 1]];
    let people = '';
    crowd.forEach(([type, x0, dir, col], i) => {
      const sc = type === 'kid' ? 0.55 : 0.68, v = 60 + 14 * i;
      const w = walkAlong(t, [[t0, x0], [stop, x0 + dir * v * (stop - t0)]], 156 * sc);
      const filming = t > film - 0.1 + 0.08 * i;
      const watch = t > stop;
      const look = watch ? (w.x < 1150 ? 0.7 : -0.7) : dir * 0.9;
      people += shadow(w.x, 770, 50) + per(w.x, 770, sc, type, { face: filming ? 'surprised' : watch ? 'surprised' : 'confident', pose: filming ? 'film' : 'down', turn: look, walk: w.walk, red: col === 2, top: ['#2EC4B6', C.RED, C.SUN][col] });
      if (filming && Math.floor(t * 7 + i * 1.7) % 4 === 0) people += P.camFlash(w.x + 90 * sc / 0.68, 770 - sc * 362 - 60, 1.2);
    });
    // The car rolls away from one finger.
    const slide = E.in(seg(t, push + 0.1, push + 1.1));
    const carX = lerp(1150, 2600, slide);
    let car = shadow(carX, G + 4, 300) + P.car(carX, G, 1.35, { color: C.RED });
    if (slide > 0 && slide < 1) car += P.speedLines(carX - 300, G - 120, 0.9, -1);
    // You walk up the street, stop, look, step up to the car and push.
    const me = walkAlong(t, [[t0, 250], [see + 0.75, 560], [push - 0.85, 560], [push - 0.15, 700]], 156 * s1);
    const o = { pose: 'down', turn: 1, walk: me.walk, face: t > see + 0.6 ? 'lookR' : 'confident' };
    const pu = span(t, push - 0.15, push + 0.9, 0.25);
    if (pu > 0) { o.arms = L.lerpPoseT('down', 'push', pu, 1); o.face = slide > 0 ? 'wink' : 'determined'; }
    let s = back + people + car + shadow(me.x, G, 120) + stk(me.x, G, s1, o);
    if (t > film - 0.1) s = camC(1.75, 520, 620, back + people);
    return s + cupBadge(t, 10, 0);
  },

  // Fame: an hour later the video is on every phone. Reporters run up to you on the street.
  // "What's your secret?" ... "Karak!"
  15: (t) => {
    const s1 = 1.12, top = G - 362 * s1;
    const ask = wt(15, 'والكل'), say = wt(15, 'وأنت'), karak = wt(15, 'الكرك');
    const back = B.outdoor('day', 700, [200, 1720]) + B.street(700, 'day');
    if (t < ask - 0.1) {
      // People everywhere watching the video on their phones, laughing, showing each other.
      const pairs = [['guy', 330, 0.8, 'phone'], ['man', 520, -0.8, 'down'], ['mom', 900, 0.6, 'phone'], ['umFahad', 1080, -0.6, 'down'], ['kid', 1430, 0.3, 'phone'], ['man', 1700, -1, 'phone']];
      let s = back;
      const walker = walkAlong(t, [[0, 1900], [ask, 1600]], 156);
      pairs.forEach(([type, x, turn, pose], i) => {
        const w = i === 5 ? walker : { x, walk: null };
        const sc = type === 'kid' ? 0.72 : 1.0;
        const face = Math.floor(t * 1.6 + i) % 3 === 0 ? 'laughing' : 'surprised';
        s += shadow(w.x, G, 100) + per(w.x, G, sc, type, { face, pose, turn, walk: w.walk, red: i === 1, top: ['#2EC4B6', C.RED, C.SUN][i % 3] });
      });
      const bub = [[430, 420, C.GREEN, 'fire'], [990, 420, C.RED, 'heart'], [1430, 560, C.ORANGE, 'play'], [1680, 420, '#5BB8FF', 'heart']];
      bub.forEach(([x, y, col, icon], i) => { const p = popIn(t, wt(15, 'كل') - 0.4 + i * 0.25); if (p > 0) s += scaleAt(x, y, p, p, P.bubble(x, y, 0.9, (i % 2 ? 1 : -1) * 6, col, icon)); });
      return camC(1.18, lerp(760, 1180, E.inOut(seg(t, 0, ask))), 560, s) + cupBadge(t, 10, 0);
    }
    // Reporters run in from both sides and surround you.
    const me = walkAlong(t, [[ask - 0.1, 520], [ask + 0.9, 860]], 156 * s1);
    const reps = [['guy', [[ask - 0.1, -250], [ask + 0.8, 470]], false, C.RED], ['man', [[ask - 0.1, 2200], [ask + 0.9, 1230]], true, '#5BB8FF'], ['mom', [[ask + 0.1, 2400], [ask + 1.1, 1440]], true, C.GREEN]];
    let reporters = '';
    reps.forEach(([type, keys, flip, col], i) => {
      const w = walkAlong(t, keys, 156 * 1.4);
      reporters += shadow(w.x, G, 100) + per(w.x, G, 1.0, type, { face: 'surprised', pose: 'offer', flip, turn: flip ? -1 : 1, walk: w.walk, add: repMic(col), talk: talk(false) });
      if (Math.floor(t * 6 + i * 2.3) % 5 === 0 && t > ask + 0.8) reporters += P.camFlash(w.x + (flip ? -60 : 60), G - 420, 1.1);
    });
    let turn = 1;
    if (t > ask + 1.0) turn = turnTo(t, ask + 1.0, 1, -1, 0.3);
    if (t > ask + 1.6) turn = turnTo(t, ask + 1.6, -1, 0.9, 0.3);
    const o = { pose: 'down', turn, walk: me.walk, face: t < ask + 1.0 ? 'surprised' : 'confident', inHand: cupIn(t) };
    if (t > karak - 0.2) { o.arms = L.lerpPoseT('down', 'cheers', E.inOut(seg(t, karak - 0.2, karak + 0.1)), turn); o.face = 'proud'; }
    const meSvg = (t > karak ? P.aura(me.x, top + 80, 1.4, t) : '') + stk(me.x, G, s1, o);
    if (t < say - 0.1) return back + reporters + shadow(me.x, G, 120) + meSvg + cupBadge(t, 10, 0);
    // Close on you, mics pushed in from both sides.
    let s = camC(2.0, me.x + 40, top + 150, blurred(back + reporters, 7) + meSvg);
    const m = E.out(seg(t, say - 0.1, say + 0.4));
    s += P.mic(lerp(-100, 520, m), 1000, 1.3, 40, C.RED) + P.mic(lerp(2020, 1420, m), 980, 1.3, -40, '#5BB8FF') + P.mic(lerp(2020, 1560, m), 640, 1.1, -70, C.GREEN);
    if (t > karak) for (let i = 0; i < 5; i++) s += P.sparkle(960 + 380 * Math.cos(i * 1.3 + t), 300 + 180 * Math.sin(i * 1.7 + t), 0.8, t * 200);
    return s + cupBadge(t, 10, 0);
  },

  // That night the queue reaches the end of the street. Abu Salim can't keep up; everyone drinks
  // and nothing happens. The power is yours alone... or so you think: behind the shop, Abu Salim
  // checks nobody is looking and lifts the biggest milk tank with one hand, whistling.
  16: (t, d) => {
    const pour = wt(16, 'أبو'), drink = wt(16, 'والكل'), noth = wt(16, 'وما'), you = wt(16, 'القوة'), alone = wt(16, 'لك'), think = wt(16, 'أو');
    if (t > think - 0.1) {
      const t0 = think - 0.1, z = E.out(seg(t, t0, d));
      let b = B.sky('night') + `<rect y="230" width="${W}" height="${G - 230}" fill="#6B5A7A"/>`;
      for (let y = 290; y < G; y += 70) b += line(`M0 ${y} L${W} ${y}`, 4, '#5A4968');
      b += `<rect x="1180" y="420" width="220" height="${G - 420}" fill="#FFE08A" ${S} stroke-width="8"/><path d="M1180 ${G} L1400 ${G} L1560 ${H} L1040 ${H} Z" fill="#FFE08A" fill-opacity="0.35"/>`;
      b += `<rect y="${G}" width="${W}" height="${H - G}" fill="#3E3550"/>` + line(`M0 ${G} L${W} ${G}`, 6);
      for (let i = 0; i < 3; i++) b += P.milkTank(1560 + i * 120, G, 0.42) + P.milkTank(1620 + i * 120, G - 126, 0.42);
      // Out of the back door, a look left, a look right... then up goes the big tank.
      const as = 1.15, a = walkAlong(t, [[t0, 1290], [t0 + 0.6, 900]], 156 * as);
      const look = t < t0 + 0.75 ? -1 : t < t0 + 1.15 ? turnTo(t, t0 + 0.75, -1, 1, 0.15) : turnTo(t, t0 + 1.15, 1, 0.2, 0.2);
      const face = t < t0 + 0.75 ? 'lookL' : t < t0 + 1.15 ? 'lookR' : 'confident';
      const lp = E.inOut(seg(t, t0 + 1.3, t0 + 1.7));
      const tankX = lerp(a.x + 200, a.x + 96 * as, lp), tankY = lerp(G, G - 512 * as + 18, lp);
      if (lp <= 0) b += P.milkTank(a.x + 200, G, 0.95);
      b += shadow(a.x, G, 120) + per(a.x, G, as, 'abuSalim', { face, pose: lp > 0 ? 'lift' : 'down', turn: look, walk: a.walk });
      if (lp > 0) b += P.milkTank(tankX, tankY, 0.95);
      if (lp >= 1) for (let i = 0; i < 2; i++) { const p = ((t - t0 - 1.7) * 0.8 + i * 0.5) % 1; b += fade(1 - p, P.note(a.x - 150 - 60 * p, 420 - 160 * p, 0.8, -15)); }
      return camC(1.05 + 0.15 * z, a.x + 60, 540, b) + cupBadge(t, 10, 0);
    }
    const cafX = 1330, s1 = 1.0;
    let back = B.outdoor('night', 720, [140]) + B.street(720, 'night');
    // Abu Salim inside the window, pouring as fast as he can, from the pot to the cup and back.
    const busy = t > pour;
    const aTurn = busy ? (Math.sin(t * 5) > 0 ? -0.8 : 0.4) : 0.2;
    const inside_ = g('translate(30 -250) scale(0.6)', person('abuSalim', { face: busy ? 'surprised' : 'confident', pose: busy ? 'pour' : 'hold', turn: aTurn })) +
      (busy ? P.pot(125, -222, 0.4, { rot: -30 + 15 * Math.sin(t * 12), t }) : '') +
      (busy ? `<path d="M-10 ${-410 + 20 * ((t * 2) % 1)} q-8 14 0 20 q8 -6 0 -20 Z" fill="#9FD8FF" stroke="${C.INK}" stroke-width="3"/>` : '');
    back += P.cafeteria(cafX, 900, 0.9, { lit: true, inside: inside_ });
    // The queue, all the way down the street, facing the window. It shuffles forward now and then.
    const types = ['man', 'guy', 'mom', 'man', 'kid', 'guy', 'umFahad', 'man', 'guy', 'mom', 'man'];
    let queue = '';
    types.forEach((type, i) => {
      const step = walkAlong(t, [[1.6 + i * 0.05, 0], [2.4 + i * 0.05, 45]], 156 * 0.8);
      const x = 995 - i * 165 + step.x;
      const drinking = t > drink && i < 5;
      const tryLift = t > noth && i < 3;
      const chat = !drinking && (i === 3 || i === 7) && Math.sin(t * 0.9 + i) > 0.2;
      const sip = drinking && !tryLift && Math.sin(t * 3 + i * 1.3) > 0.55;
      const face = tryLift ? 'strain' : sip ? 'blink' : chat ? 'laughing' : 'confident';
      const sc = type === 'kid' ? 0.62 : 0.8;
      queue += shadow(x, G - 10, 70) + per(x, G - 10, sc, type, { face, pose: tryLift || drinking ? 'hold' : 'down', turn: chat ? -0.7 : 0.8, walk: step.walk, red: i % 2, top: ['#2EC4B6', C.RED, C.SUN][i % 3] });
      if (drinking && !tryLift) queue += P.karak(x + 20 * sc / 0.8, G - 10 - 362 * sc + 176 * sc + 40 - (sip ? 50 : 0), 0.4, { steam: false });
      if (tryLift) queue += P.chair(x, G - 10 - 362 * sc + 176 * sc + 90, 0.6) + P.strainLines(x, G - 10 - 362 * sc, 0.6);
    });
    // You, on the far side of the shop, watching with your cup; then a word with the viewer.
    const sx = 1765, o = { pose: 'down', turn: -1, face: 'confident', mute: false, inHand: cupIn(t) };
    const dk = span(t, you + 0.1, alone - 0.15, 0.25);
    if (dk > 0) { o.arms = L.lerpPoseT('down', 'drink', dk, -1); if (dk > 0.5) o.face = 'blink'; }
    if (t > alone) { o.turn = turnTo(t, alone, -1, -0.15, 0.3); o.pose = 'flex'; o.face = 'wink'; o.inHand = {}; }
    const meSvg = (t > alone ? P.aura(sx, G - 280, 1.0, t) : '') + shadow(sx, G, 110) + stk(sx, G, s1, o);
    const world = back + queue + meSvg;
    let s;
    if (t < pour - 0.15) { const pan = E.inOut(seg(t, 0, pour - 0.15)); s = camC(1.25 - 0.2 * pan, lerp(300, 820, pan), 560, back + queue); }
    else if (t < drink - 0.1) s = camC(1.8, 1250, 610, back + queue);
    else if (t < you - 0.1) s = camC(1.3, 640 + 60 * seg(t, drink, you), 600, back + queue);
    else s = camC(1.55, 1560, 600, world);
    return s + cupBadge(t, 10, 0);
  },

  // Scientists come in to test the karak: milk, tea, cardamom, normal. They test you: the screen
  // goes off the chart. They look at each other... "We honestly don't know."
  17: (t) => {
    const test = wt(17, 'فحصوا'), say1 = wt(17, 'وقالوا'), milk = wt(17, 'حليب'), tea = wt(17, 'وشاي'), card = wt(17, 'وهيل'), you = wt(17, 'وفحصوك'), say2 = wt(17, 'وقالوا', 2);
    const sS = 1.05;
    let back = lab();
    back += `<rect x="300" y="700" width="760" height="30" rx="8" fill="#8FA3B5" ${S} stroke-width="6"/>` + line('M340 730 L340 900 M1020 730 L1020 900', 12);
    back += P.microscope(440, 700, 0.9) + P.karak(720, 700, 0.6, { t });
    if (t < you - 0.1) {
      let s = back;
      const icons = [[milk, (x) => P.milkCarton(x, 470, 1.0)], [tea, (x) => P.teaBox(x, 450, 1.15)], [card, (x) => P.cardamom(x, 400, 1.5)]];
      icons.forEach(([a, draw], i) => { const p = popIn(t, a); if (p > 0) s += scaleAt(560 + i * 220, 400, p, p, draw(560 + i * 220)); });
      const a = walkAlong(t, [[0, -150], [1.5, 250]], 156 * sS), b = walkAlong(t, [[0, 2150], [1.9, 1150]], 156 * sS);
      const peek = span(t, test, say1 - 0.05, 0.2);
      const talking = inside(t, say1, you);
      s += shadow(a.x, G, 110) + rotAt(9 * peek, a.x, G, per(a.x, G, sS, 'scientist', { face: peek > 0.5 ? 'blink' : talking ? 'confident' : 'lookR', turn: 1, walk: a.walk, talk: talk(talking && t < milk) }));
      s += shadow(b.x, G, 110) + per(b.x, G, sS, 'scientist', { face: 'confident', pose: talking ? 'point' : 'down', flip: true, turn: -1, walk: b.walk, talk: talk(t > milk) });
      return s;
    }
    // You get tested: the screen goes off the chart. Then the two of them, face to face.
    const p = seg(t, you, you + 1.2), close = say2 - 0.15;
    let s = back + P.monitor(1440, 300, 1.0, lerp(0.2, 1.6, p), t) + `<path d="M1440 420 Q1440 640 1610 640" fill="none" stroke="${C.INK}" stroke-width="8"/>`;
    const meSvg = shadow(1680, G, 110) + stk(1680, G, 1.0, { pose: 'flex', face: 'proud', turn: -0.5, mute: true }) + (p >= 1 ? P.exclaim(1680, 230, 0.8) : '');
    const faceEach = t > close;
    const sci = shadow(940, G, 110) + per(940, G, sS, 'scientist', { face: t > say2 ? 'worried' : 'surprised', pose: t > say2 + 0.3 ? 'scratch' : 'down', turn: faceEach ? 1 : 0.8, talk: talk(t > say2) }) +
      shadow(1300, G, 110) + per(1300, G, sS, 'scientist', { face: t > say2 ? 'worried' : 'surprised', pose: t > say2 + 0.3 ? 'shrug' : 'down', flip: faceEach, turn: faceEach ? -1 : 0.8 });
    if (!faceEach) return camC(1.3, 1360, 560, s + sci + meSvg);
    return camC(2.0 + 0.1 * seg(t, close, 8.84), 1130, G - 362 * sS + 140, blurred(s + meSvg, 7) + sci);
  },

  // But power has a price. A giant price tag swings down in front of you. Then: every screen you
  // touch breaks, spoons bend, and the bed ends up on the floor.
  18: (t) => {
    const p1 = wt(18, 'ما'), crack = wt(18, 'تنكسر'), p2 = wt(18, 'ما', 2), spoonAt = wt(18, 'بالملعقة'), p3 = wt(18, 'وسريرك'), fall = wt(18, 'صار');
    let s = `<rect width="${W}" height="${H}" fill="#FFF4DE"/>`;
    if (t < p1 - 0.1) {
      s = B.room('#FFF4DE', 780);
      const me = walkAlong(t, [[0, 480], [1.05, 860]], 156 * 1.12);
      const drop = E.back(seg(t, 0.55, 1.0)), sw = 10 * Math.sin(t * 3) * seg(t, 0.8, 1.2);
      const o = { pose: 'down', turn: 1, walk: me.walk, face: t > 1.1 ? 'lookUp' : 'confident' };
      if (t > wt(18, 'ثمن')) { o.arms = L.lerpPoseT('down', 'shrug', E.inOut(seg(t, wt(18, 'ثمن'), wt(18, 'ثمن') + 0.3)), 1); o.face = 'worried'; }
      s += shadow(me.x, G, 130) + stk(me.x, G, 1.12, o) + priceTag(1330, lerp(-300, 360, drop), 1.1, sw);
      return camC(1.15, 1050, 560, s);
    }
    // Three panels, right to left: phone, spoon, bed.
    const a1 = seg(t, p1 - 0.1, p1 + 0.2), a2 = seg(t, p2 - 0.1, p2 + 0.2), a3 = seg(t, p3 - 0.1, p3 + 0.2);
    // You try to type, very gently: the finger taps, the text grows... and on "breaks" the screen cracks.
    const typing = seg(t, p1 + 0.15, crack), tap = t < crack ? Math.max(0, Math.sin((t - p1) * Math.PI * 2 * 1.7)) ** 3 * (typing > 0 ? 1 : 0) : 0;
    const l1 = -26 + 46 * Math.min(1, typing * 1.6), l2 = -26 + 36 * Math.max(0, typing * 1.6 - 0.6);
    const hx = lerp(90, 0, E.out(seg(t, p1 - 0.1, p1 + 0.5))) - 14 * tap, hy = lerp(120, 0, E.out(seg(t, p1 - 0.1, p1 + 0.5))) - 18 * tap;
    const ph = `<rect x="1210" y="150" width="500" height="700" fill="#DCEEFF"/>` + rotAt(1.2 * tap, 1460, 470, P.phone(1460, 470, 2.4, { cracked: t > crack, screen: line(`M-26 -40 L${l1} -40` + (l2 > -26 ? ` M-26 -20 L${l2} -20` : ''), 6, '#7AA9D6') })) +
      g(`translate(${hx} ${hy})`, P.hand(1640, 640, 1.2) + line('M1600 640 L1540 560', 26) + line('M1600 640 L1540 560', 14, '#fff'));
    s += panel(1460, 500, 700, ph + (t > crack ? fade(1 - seg(t, crack + 0.2, crack + 0.8), P.exclaim(1300, 300, 0.7)) : ''), a1, 'pp1');
    const sp = `<rect x="710" y="150" width="500" height="700" fill="#FFE7C2"/>` + bowl(960, 680, 1.2) + P.spoon(960, 520, 1.4, E.out(seg(t, spoonAt, spoonAt + 0.5)), -10);
    if (a2 > 0) s += panel(960, 500, 700, sp, a2, 'pp2');
    const bd = `<rect x="210" y="150" width="500" height="700" fill="#2C3768"/>` + P.moonIcon(330, 260, 0.6) + P.bed(460, 760, 0.85, E.out(seg(t, fall, fall + 0.3))) +
      lying(470, 560 + 50 * E.out(seg(t, fall, fall + 0.3)), 0.45, t > fall ? 'surprised' : 'blink');
    if (a3 > 0) s += panel(460, 500, 700, bd, a3, 'pp3');
    return shaken(t, fall, 0.3, 10, s);
  },

  // The hardest part: you walk over to kiss your grandma's head... and stop, afraid of your own
  // strength. You back away and greet her from a distance.
  19: (t) => {
    const want = wt(19, 'تبي'), afraid = wt(19, 'بس'), wave_ = wt(19, 'فتسلّم');
    let back = B.room('#F2E3CF', 760, true);
    for (let i = 0; i < 6; i++) back += `<rect x="${60 + i * 310}" y="640" width="280" height="120" rx="30" fill="#B8343A" ${S} stroke-width="6"/>` + line(`M${90 + i * 310} 700 L${310 + i * 310} 700`, 6, C.SUN);
    const s1 = 1.1;
    const me = walkAlong(t, [[0, 1560], [want - 0.4, 1560], [want + 0.85, 860], [afraid + 0.5, 860], [wave_ - 0.05, 1460]], 156 * s1);
    const backing = t > afraid + 0.5;
    const o = { pose: 'down', turn: -1, face: 'confident', walk: me.walk && backing ? { ph: -me.walk.ph, amp: me.walk.amp } : me.walk };
    const lean = span(t, want + 0.8, afraid - 0.05, 0.3);
    if (lean > 0) { o.lean = 10 * lean; o.face = 'blink'; }
    if (inside(t, afraid, wave_)) {
      o.arms = L.lerpPoseT('down', 'hold', E.inOut(seg(t, afraid, afraid + 0.3)), -1); o.face = 'worried';
      o.turn = turnTo(t, afraid, -1, -0.5, 0.3);
    }
    if (t > wave_) { o.arms = L.lerpPoseT('down', 'wave', E.inOut(seg(t, wave_, wave_ + 0.3)), -1); o.face = 'laughing'; o.headRot = 4 * Math.sin(t * 8); }
    const shiver = inside(t, afraid + 0.2, wave_) ? wave(t, 10, 3) : 0;
    const gm = t > wave_ + 0.2 ? { face: 'laughing', pose: 'wave' } : t > afraid + 0.4 ? { face: 'surprised', pose: 'down' } : { face: 'confident', pose: 'down' };
    const gran = shadow(560, G, 110) + per(560, G, 1.0, 'grandma', { ...gm, turn: 0.8 });
    const meSvg = shadow(me.x, G, 120) + stk(me.x + shiver, G, s1, o);
    let s = back + gran + meSvg;
    if (t > wave_ + 0.3) { const p = (t - wave_ - 0.3) % 1.6 / 1.6; s += fade(1 - p, P.heart(760, 420 - 220 * p, 0.9 + 0.3 * p)); }
    if (inside(t, afraid - 0.05, wave_ - 0.1)) return camC(1.9, me.x - 40, G - 362 * s1 + 140, blurred(back + gran, 7) + meSvg);
    return camC(1.08, 1010, 560, s);
  },

  // Next morning the power is gone: you walk up to the same sofa and it will not move. It resets
  // every time you sleep. So: ten cups every morning... and Mom wants to know where the milk went.
  20: (t) => {
    const wake = wt(20, 'وتصحى'), tryAt = wt(20, 'وتحاول'), still = wt(20, 'وما'), gone = wt(20, 'القوة'), means = wt(20, 'يعني'), every = wt(20, 'لازم'), mom = wt(20, 'وأمك'), where = wt(20, 'وين');
    if (t < tryAt - 0.1) {
      // Night, asleep; then morning light and a big stretch.
      const morning = seg(t, wake, wake + 0.6);
      let s = `<rect width="${W}" height="${H}" fill="${morning > 0.5 ? '#FFF1DA' : '#2C3768'}"/>` + B.windowView(1460, 330, 0.7, morning > 0.5 ? 'morning' : 'night');
      s += P.bed(900, G, 1.4, 0);
      const st = span(t, wake + 0.35, tryAt - 0.3, 0.3);
      s += at(900, 560, 0.7, rotAt(-90, 0, 140, L.stiko({ pose: 'down', arms: st > 0 ? L.lerpPose('down', 'armsUp', st) : undefined, face: morning > 0.5 ? (st > 0.5 ? 'blink' : 'confident') : 'blink', mute: true })));
      if (morning < 0.5) s += P.zzz(1100, 420, 1);
      return s;
    }
    if (t < every - 0.1) {
      // The same living room. You walk up to the sofa... it won't move. The badge falls back to one.
      const s1 = 1.12, back = homeRoom();
      const me = walkAlong(t, [[tryAt - 0.1, 1780], [tryAt + 0.6, 1250]], 156 * s1);
      const o = { pose: 'down', turn: -1, walk: me.walk, face: 'confident' };
      const rp = E.inOut(seg(t, tryAt + 0.6, tryAt + 0.85)), letGo = E.inOut(seg(t, still + 0.35, still + 0.6));
      const pulling = t > tryAt + 0.85 && t < still + 0.35;
      if (t > tryAt + 0.6) { o.arms = L.lerpPoseOf(L.lerpPoseOf(L.SIDE.down, L.SIDE.reach, rp), L.SIDE.hold, letGo); o.face = pulling ? 'strain' : 'confident'; }
      if (pulling) o.lean = -6;
      if (t > still + 0.35) { o.turn = turnTo(t, still + 0.35, -1, -0.45, 0.3); o.face = 'worried'; }
      if (t > means) { o.turn = turnTo(t, means, -0.45, -0.15, 0.3); o.face = 'deadpan'; o.arms = L.lerpPoseOf(L.poseT('hold', -0.45), L.poseT('down', -0.15), E.inOut(seg(t, means, means + 0.3))); }
      let s = back + shadow(900, G, 300) + P.sofa(900 + (pulling ? wave(t, 9, 2) : 0), G - 4, 1.15) + shadow(me.x, G, 120) + stk(me.x, G, s1, o);
      if (pulling) s += P.strainLines(me.x, G - 420, 1.0);
      if (t > gone) { const p = popIn(t, gone); s += scaleAt(me.x + 40, G - 560, p, p, thought(me.x + 40, G - 560, 0.75, P.moonIcon(-20, -10, 0.7) + P.zzz(40, -20, 0.45))); }
      s = camC(t < still + 0.35 ? 1.25 : 1.55, t < still + 0.35 ? 1150 : me.x - 40, 600, s);
      const n = t < gone ? 10 : Math.max(0, Math.round(10 - 10 * seg(t, gone, gone + 0.9)));
      return s + P.badge(W, ar(n), n ? '×' + ar(2 ** n) : '×١', 0, { hot: false });
    }
    // Ten cups on the counter, gone in a flash. Then Mom walks in with the empty milk carton.
    let back = B.kitchen('#F3EDE2', 760);
    const g0 = every + 0.2, g1 = mom - 0.25;
    const drunk = Math.min(10, Math.floor(10 * seg(t, g0, g1)));
    for (let i = 0; i < 10 - drunk; i++) back += P.karak(560 + i * 85, 760, 0.55, { steam: false });
    for (let i = 0; i < drunk; i++) back += P.karak(1700 + (i % 4) * 46, 760 - Math.floor(i / 4) * 52, 0.4, { steam: false, empty: true });
    const sx = 1530, s1 = 1.1;
    const o = { pose: 'down', turn: -1, face: 'confident', mute: t > where - 0.1 };
    if (t > g0 && t < g1 + 0.2) {
      const ph = 0.5 - 0.5 * Math.cos(2 * Math.PI * (t - g0) / 0.3);
      o.arms = L.lerpPoseOf(L.SIDE.cupOut, L.SIDE.drink, ph); o.face = 'blink'; o.inHand = cupIn(t, { steam: false });
    } else if (t > g1 + 0.2) { o.arms = L.SIDE.hold; o.face = t > where + 0.4 ? 'blink' : 'surprised'; o.inHand = cupIn(t, { steam: false, empty: true }); }
    const meSvg = P.aura(sx, G - 280, drunk / 5, t) + shadow(sx, G, 120) + stk(sx, G, s1, o);
    let momSvg = '';
    if (t > mom - 0.7) {
      const mw = walkAlong(t, [[mom - 0.7, -150], [mom + 0.35, 430]], 156 * 1.1);
      momSvg = shadow(mw.x, G, 110) + per(mw.x, G, 1.1, 'mom', { face: 'deadpan', pose: 'offer', turn: 1, walk: mw.walk, talk: talk(t > where) }) +
        P.milkCarton(mw.x + 176 * 1.1, G - 362 * 1.1 + 130 * 1.1 + 40, 0.8, 180);
      const dp = (t * 1.2) % 1;
      momSvg += `<path d="M${mw.x + 194} ${G - 362 * 1.1 + 200 + 120 * dp} q-8 14 0 20 q8 -6 0 -20 Z" fill="#fff" stroke="${C.INK}" stroke-width="3"/>`;
    }
    let s = back + meSvg + momSvg;
    if (t > where - 0.15) s = camC(2.2, 500, G - 362 * 1.1 + 120, blurred(back + meSvg, 7) + momSvg);
    return s + P.badge(W, ar(drunk), '×' + ar(2 ** drunk), 0, { hot: drunk >= 10 });
  },
};

module.exports = { SCENES };
