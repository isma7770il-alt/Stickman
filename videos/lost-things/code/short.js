// The Short, 1080x1920: eleven scenes at one clean door, one thing to look at in each. Rendered by film.js with SHORT=1.
const K = require('./kit'), { INK, st, cl, ez, mix, pop, wob, F, put, txt, op, shade, glow, me, stiko, P, card, tag, dust, burst, sleeve, hand, granny, salem, cat } = K;
const { img, svg, room, shots, enter } = require('./sets'), { X } = require('./part3'), { X4 } = require('./part4'), P2 = require('./part2'), { tears, kid } = X, { toLight, HEART } = X4;
const HUG = { R: { s: [50, 114], c: [100, 200], h: [34, 214] }, L: { s: [-52, 116], c: [-100, 200], h: [-34, 218] } };
// The camera stands still, feet above the words; only a slow push in.
const cam = (q = 0, x = 960, z = 1.55, y = 735) => ({ x, y, z: z + .02 * q }), bob = (t, x, y, s, b, r = 4) => put(x, y + 8 * Math.sin(t * 2.4), s, wob(t, .5, r), b, 'day');
const S = (o, body, c, x = {}) => ({ L: [...room(o), svg(body)], cam: c, soft: 1, ...x });
const show = (t, k, face = 'surprised', extra = '') => (q) => S({ t, door: 1 }, glow(1000, 590, 330, .9) + bob(t, 1000, 590, 2 * pop(q, 0), P[k]) + extra + me(772, 1000, 1.1, { turn: .8, face, pose: 'reach' }), cam(q));
// Five of the things, side by side, turn to light one after the other.
const fade = (q) => [['bear', 780, 850, 1.05], ['ball', 1140, 850, 1.05], ['wallet', 960, 850, 1.05], ['watch', 830, 590, 1.05], ['key', 1090, 590, 1.05]].map(([k, x, y, s], i) => { const u = q - .35 - i * .3, v = cl(u / .5), w = cl(u / 2.2); return (v < 1 ? op(1 - v, put(x, y - 60 * v + 5 * Math.sin(q * 3 + i), s * (1 - .4 * v), wob(q, .6, 4, i), P[k], 'day')) : '') + (u > 0 && w < 1 ? [0, 1, 2].map((j) => glow(x + (j - 1) * 34 + 26 * Math.sin(u * 2 + i + j), y - 40 - 260 * u - j * 26, (34 - 8 * j) * Math.min(1, u * 4), 1.4 * (1 - w))).join('') : ''); }).join('');
const RUN = { time: 'sunset', door: 1 };
module.exports = {
  1: (t, d, at) => { const e = at.end('يدق'), ks = [.05, .32, e - .1, e + .16]; return shots(t, d, [
    [0, () => S({ time: 'night', t, knocks: ks, under: 1 }, glow(960, 890, 420, .7) + dust(t, 30), cam(0, 960, 1.55 + .12 * ez(t, 0, 3)))],
    [at('واللي') - .08, (q) => S({ time: 'night', t, under: 1 }, glow(960, 890, 420, .8) + [-46, 46].map((x) => `<ellipse cx="${F(960 + x + wob(t, .5, 3))}" cy="880" rx="28" ry="10" fill="#1B1430"/>`).join(''), cam(q, 960, 2.2, 760)), 1],
    [at('ضاع') - .05, (q) => S({ time: 'night', t, under: 1 }, glow(960, 890, 420, .6) + me(772, 1000, 1.15, { turn: .8, face: 'worried', pose: 'hold' }, 'rR') + dust(t, 30), cam(q))]]); },
  2: (t, d, at) => { const o = at('تفتح') - .1, f = at('فردة') - .1; return shots(t, d, [
    [0, () => S({ t, knocks: [.2, .45], door: ez(t, o, o + .4) }, (t > o + .3 ? shade(1000, 960, 70) + put(1000, 884, .95, 0, P.sock, 'day') : '') + me(772, 1000, 1.1, { turn: .8, face: t > o + .3 ? 'surprised' : 'lookR', pose: t > o ? 'reach' : 'down' }), cam(t))],
    [f, show(t, 'sock', 'proud')]]); },
  3: (t, d, at) => { const a = at('وسماعة') - .08, b = at('وخمسين') - .08, c = at('تقول') - .05; return shots(t, d, [
    [0, (q) => S({ t, door: 1 }, burst(q + .3, 1010, 560, 26, 5, ['pencil', 'pen'], { rate: .05, vy: -650, sx: 330, sy: 260, g: 1500, life: 2, s: 1.1 }) + me(772, 1000, 1.1, { turn: .8, face: 'surprised', pose: 'clap' }), cam(q)), 1],
    [a, show(t, 'bud'), 1],
    [b, (q) => S({ t, door: 1 }, glow(1080, 470, 330, .9) + bob(t, 1090, 440, 1.75 * pop(q, 0), P.note) + put(1090, 600, .95 * pop(q, .3), 3, tag('أيام المدرسة', '#FFF3D6', 370, 54), 'day') + me(755, 1000, 1.1, { turn: .8, face: 'proud', pose: 'reach' }), cam(q)), 1],
    [c, (q) => S({ t, door: 1 }, burst(q + .5, 960, 560, 40, 9, ['note', 'coin'], { rate: .07, vy: -650, sx: 520, sy: 260, g: 1100, life: 2, s: .9 }) + me(960, 1000 - 24 * Math.abs(Math.sin(t * 6)), 1.25, { face: 'laughing', pose: 'armsUp' }, 'day', wob(t, 2.2, 6)), cam(q))]]); },
  4: (t, d, at) => { const w = at('تجيك') - .15, g = at('الدرج') - .25, f = at('الثلاجة') - .25, k = at('كل') - .1, w4 = at('رجع') - .05; const S16 = (q, x, z) => ({ ...P2[16](t - w, k - w, (n) => at(n) - w), cam: { x, y: 540, z }, full: 1, soft: 1 }); return shots(t, d, [
    [0, () => S({ time: 'afternoon', t, knocks: [.1, .3, .5, .7] }, me(772, 1000, 1.1, { turn: .8, face: 'worried', pose: 'reach' }), cam(t)), 1],
    [w, (q) => S16(q, 420, 1.55), 1], [g, (q) => S16(q, 660, 1.6), 1], [f, (q) => S16(q, 1590, 1.5), 1],
    [k, (q) => { const y = mix(1060, 730, ez(q, 0, 1.1)); return { L: [...room({ time: 'afternoon', t }), svg(me(960, 1000, 1.25, { face: q > .7 ? 'strain' : 'worried', pose: 'armsUp' }, 'day', wob(t, .8, 2))), img('band', { x: -240, y: y - 40 + 6 * Math.sin(t * 2.2) }), svg(`<rect x="-240" y="${F(y + 1150)}" width="2400" height="900" fill="#8C78B4"/>`)], cam: cam(q), soft: 1, pad: 1, nocap: t > w4 - .05, over: t > w4 ? put(540, 210, pop(t, w4), -3, txt(0, 0, 230, 'رجع!', '#FFD93B', 50)) : '' }; }]]); },
  5: (t, d, at) => { const a = at('وحتى') - .06, b = at('وحشتني') - .08; return shots(t, d, [
    [0, (q) => { const w = enter(q, .1, 1010, 975, 1.25, (x, y, z) => shade(x, y, 110 * z) + put(x, y - 140 * z, z, 0, cat('sit', t), 'rT'), .8); return S({ time: 'sunset', t, door: w.door, behind: w.behind }, w.front + me(745, 1000, 1.1, { turn: .8, face: 'surprised', pose: 'clap' }), cam(q)); }],
    [1.2, (q, l) => S({ time: 'sunset', t, door: 1 - ez(q, l - .4, l - .08) }, glow(960, 700, 560, .6) + me(960, 1000, 1.35, { face: 'laughing', pose: 'hold', held: put(4, 172, .74, wob(t, .9, 4), cat('sit', t)), arms: HUG }, 'rT', wob(t, .8, 2)) + [0, 1].map((i) => { const u = (q * .5 + i * .5) % 1; return put(790 + i * 340, 430 - 200 * u, .7 * Math.min(1, u * 5, (1 - u) * 4), wob(t, .8, 10, i), HEART); }).join(''), cam(q)), 1],
    [a, (q) => { const w = enter(q, .02, 960, 985, 1.2, (x, y, z) => salem(x, y, z, { face: 'lookL', turn: -.3, pose: 'hold', held: put(0, 176, .8, wob(t, .6, 8), P.ball) }, 'rT'), .88); return S({ ...RUN, t, door: w.door, behind: w.behind }, w.front, cam(q)); }],
    [b, (q) => S({ ...RUN, t }, glow(960, 640, 460, .5) + me(800, 1000, 1.12, { turn: .8, face: q > .4 ? 'proud' : 'surprised', pose: 'reach' }) + salem(1120, 1000, 1.12, { turn: -.8, face: 'proud', pose: 'reach' }, 'rT') + (q > .3 ? put(960, 400, 1.2 * pop(q, .3), wob(t, 1, 5), HEART) : ''), cam(q)), 1]]); },
  // The laugh: nobody at the door, a laugh, and then little Stiko, made of light, runs in.
  6: (t, d, at) => { const e = at.end('الباب'), o = at('وما') - .15, h = at.end('ضحكة') - .15, k = at('ضحكتك') - .15; return shots(t, d, [
    [0, () => S({ time: 'sunset', t, knocks: [e + .02, e + .26], door: ez(t, o, o + .4) }, me(772, 1000, 1.1, { turn: .8, face: t > o + .3 ? 'lookR' : 'surprised', pose: t > o + .3 ? 'shrug' : 'down' }), cam(t))],
    [h - .1, (q) => S({ ...RUN, t }, glow(960, 620, 430, .55 + .3 * Math.sin(t * 9)) + [0, 1].map((i) => { const u = cl((q - i * .5) / 1.3); return u > 0 && u < 1 ? op(Math.min(1, u * 6, (1 - u) * 4), put(1075 + i * 50, 780 - 340 * u, .66 + .2 * u, i ? 7 : -7, txt(0, 0, 120, 'هههه', '#FFE27A', 22))) : ''; }).join('') + me(772, 1000, 1.1, { turn: .8, face: 'surprised', pose: 'clap' }, 'rR'), cam(t)), 1],
    [k, (q, l) => { const j = .7, u = cl((q - j) / 1.2), x = mix(1035, 1150, ez(u, 0, 1)), run = u > 0 && u < 1; return S({ ...RUN, t }, (run || q < j ? '' : glow(1150, 760, 330, .5)) + kid(x, mix(900, 1005, u) - (run ? 0 : 34 * Math.abs(Math.sin(q * 6))), mix(.7, .92, u) * pop(q, 0), q * 2.6, run ? {} : { turn: u ? -.6 : 0, pose: 'armsUp', walk: null }) + me(765, 1000, 1.1, { turn: .8, face: q > 1 ? 'proud' : 'surprised', pose: q > 1 ? 'reach' : 'down' }, 'rR') + dust(t, 40), cam(q)); }]]); },
  7: (t, d, at) => { const a = at('وفجأة') - .1, k = at('ودقة') - .32; return shots(t, d, [
    [0, () => ({ L: [...room({ time: 'sunset', t }), img('mound', { x: 190, y: 460 }), svg(`<rect x="-240" y="1420" width="2400" height="400" fill="#8C78B4"/>` + put(955, 640 - 362 * .85, .85, wob(t, .5, 3), stiko({ pose: 'shrug', face: 'surprised', turn: .5 }), 'rR'))], cam: cam(t), soft: 1, pad: 1 })],
    [a, (q) => S({ time: q > .28 ? 'night' : 'sunset', t }, me(960, 1000, 1.25, { face: 'surprised', turn: .3, pose: 'down' }, 'rR') + dust(t, 30), cam(q))],
    [k - .35, (q) => S({ time: 'night', t, under: 1, knocks: [k] }, glow(960, 890, 420, .75) + dust(t, 30), cam(0, 960, 1.55 + .2 * ez(q, 0, 2.5)))]]); },
  8: (t, d, at) => { const g = at('جدتك') - .1; return shots(t, d, [
    [0, (q, l) => { const p = ez(q, .1, l) * .8; return { L: [...room({ time: 'gold', out: 'gold', door: p, t }).map((x) => x[0] === 'scr' ? [x[0], x[1], .2 + p] : x), ['mul', 'linear-gradient(#6E62B8,#3E3780)', 1 - ez(q, .1, l) * .9], svg(glow(960, 620, 300 + 600 * p, p) + me(772, 1000, 1.1, { turn: .85, face: 'surprised', pose: 'down' }, 'rR'))], cam: cam(q), soft: 1 }; }],
    [g, (q) => { const r = S({ time: 'gold', door: 1, t }, glow(960, 620, 620, .55) + granny(960, 985, 1.2, { arms: 'hold', to: 'open', k: ez(q, .5, 1.2), look: 0 }, 'rT') + dust(t, 40), cam(q)); r.L.push(['scr', 'linear-gradient(#FFF6DC,#FFF6DC)', .85 * (1 - ez(q, 0, .5))]); return r; }]]); },
  9: (t, d, at) => { const a = at('ما') - .08, G = { time: 'gold', door: 1, t }; return shots(t, d, [
    [0, (q) => S(G, glow(960, 620, 520, .4) + granny(1100, 1000, 1.12, { arms: 'left', look: -1, face: 'soft', tilt: wob(t, .6, 3) }) + me(800, 1000, 1.1, { turn: .8, face: 'sad', pose: 'reach' }, 'rR'), cam(q))],
    [a, (q) => S(G, granny(960, 1000, 1.35, { arms: 'hold', to: 'heart', k: ez(q, .2, 1), face: 'sad', look: -.2, tilt: wob(t, .4, 3) }) + tears(957, 1000 - 402 * 1.35 + 22, 1.06, t * .7), cam(q))]]); },
  10: (t, d, at) => { const a = at('ومع') - .1, b = at('إلا') - .05; return shots(t, d, [
    [0, (q) => S({ time: 'gold', door: 1, t }, glow(960, 700, 620, .5) + granny(1060, 1000, 1.15, { arms: 'hold', noL: true, look: -1, face: 'smile', tilt: -6 }) + me(850, 1010, 1.05, { turn: .8, face: 'proud', pose: 'hug' }, 'rR', 5) + sleeve('M990 800 Q900 850 806 806', '#A83E68', 40) + hand(800, 802), cam(q))],
    [a, (q, l) => { const r = S({ time: 'dawn', t }, fade(q), cam(q)); r.L.push(['scr', 'linear-gradient(#FFF6DC,#FFF6DC)', .5 * ez(q, l - .3, l)]); return r; }],
    [b, (q) => S({ time: 'sunrise', t }, glow(960, 850, 420, .7) + shade(975, 1000, 150) + put(960, 890, 1.55, wob(t, .7, 3), P.sock, 'day'), cam(q))]]); },
  11: (t, d, at) => { const a = at('وش') - .1; return S({ time: 'sunrise', t }, me(960, 1000, 1.18, { face: 'proud', pose: 'hold', held: put(0, 150, .9, wob(t, 1, 4), P.sock), arms: HUG }), cam(t), { nocap: t > a, over: t > a ? put(540, 235, pop(t, a), 0, card(['وش الشي اللي', 'تتمنى يرجع لك؟'], '#fff', '#E8573C', 104, 900, 340)) : '' }); },
};
