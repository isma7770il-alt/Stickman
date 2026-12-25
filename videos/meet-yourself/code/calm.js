// The calm cut: only the story of the father and his call, from the old recording. Few shots, one idea at a time.
// Usage: node calm.js OUT.mp4 | node calm.js --stills DIR | node calm.js --frames DIR use.json (only the frames that are null in the list) | node calm.js --list   (then: python calm_sound.py)
process.env.CALM = '1';  // no thumb over the name on the phone
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), { chromium } = require('playwright');
const { T, frame, open, SCENES } = require('./film'), K = require('./kit'), { st, cl, ez, mix, wob, R, N, txt, put, glow, me, meBack, older, oldBack, P, bigPhone, sweat, op, F, seatAbu } = K, H = require('./home'), { svg, place, lit, lift, outer, shots } = require('./sets'), FPS = 30;
const hold = (p, s = .62, r = -8) => ({ R: (x, y) => put(x - 4, y - 26, s, r, p) }), S = (n) => T[(n > 100 ? n / 10 : n) - 1];
// The phone always shows who is calling: his father.
const dad = (t, z = 1.12, red) => ({ L: [svg(R(-400, -300, 2720, 1680, red ? '#3A1226' : '#F2BE88') + (red ? '' : R(-400, 700, 2720, 700, '#C96F55')) + glow(960, 420, 1000, .7, red ? 'R' : undefined) + put(960, 470, 1, wob(t, 4, .7), bigPhone(t, { mode: 'ring', thumb: 0, bars: 1 }))), ...(red ? [['mul', 'radial-gradient(circle at 1500px 900px,#FFE8E0 0,#F0A098 460px,#6A2440 1200px)', 1]] : [])], cam: { y: 470, z }, free: 1 });
// One word of scene 4 was spoken wrong (a man became men): it is left out, "and in it is one, his back to you".
const GAP4 = [2.3333, 2.69]; // Left out because it looked or sounded wrong: the lift that stops with a flash (12), the two standing still (11, 19), the empty wall (56), "dust" (42), the burnt rice (88).
S(42).caps.forEach((c) => { c.text = c.text.replace(' وتقول', '').replace(/،$/, ''); }); { const c = S(98).caps, i = c.findIndex((x) => x.text.startsWith('ودق')); c[i].text = 'ودق عليه الحين!'; c[i].end = c.at(-1).end; c.splice(i + 1); }  // one sentence, said and written together
S(4).caps.forEach((c) => { c.text = c.text.replace('رجال ', ''); });
Object.assign(SCENES, {
  1: (t, d, at) => shots(t, d, [
    [0, () => dad(t, 1.15, 1)],
    [at('وجنبك') - .05, (q, l) => ({ L: lift(me(700, 960, 1.5, { turn: .75, pose: 'phone', face: 'worried', inHand: hold(P.phone) }) + older(1230, 960, 1.5, { turn: -.75, pose: 'down', face: 'sad' }), 'red'), cam: { x: mix(960, 1010, ez(q, 0, l)), y: 540, z: mix(1.25, 1.4, ez(q, 0, l)) } })],
    [at('يبكي') - .05, (q, l) => ({ L: lift(older(960, 960, 1.5, { face: 'sad', pose: 'hold' }), 'red'), cam: { x: 960, y: 440, z: mix(1.9, 2.3, ez(q, 0, l)) } })]]),
  2: (t, d, at) => shots(t, d, [
    [0, () => ({ L: [svg(R(-400, -300, 2720, 1680, '#FFD37A') + put(960, 500, 1.5, 0, `<circle r="230" fill="#fff" ${st(16)}/>${N(12, (i) => `<path d="M0 -196 V-172" ${st(12)} transform="rotate(${i * 30})"/>`)}<path d="M0 0 V-160" ${st(12)} transform="rotate(${252 + t * 6})"/><path d="M0 0 V-104" ${st(18)} transform="rotate(${261 + t * .5})"/><path d="M0 40 V-170" stroke="#E8453C" stroke-width="7" stroke-linecap="round" transform="rotate(${120 + 6 * (Math.floor(t * 2) + Math.min(1, (t * 2 % 1) * 6))})"/><circle r="16" fill="#E8453C" ${st(6)}/>`))], cam: { z: 1 }, free: 1 })],
    [at('تطلع') - .05, (q, l) => { const s = at('ومتأخر') - at('تطلع'), k = cl(q / s), x = mix(60, 1200, k); return { L: lit([place('corridor')], me(x, 1010, 1.35, k < 1 ? { turn: 1, walk: q * 2, pose: 'run', face: 'confident', lean: 4 } : { face: 'worried', pose: 'hold' }) + (k < 1 ? '' : sweat(1200, 420, t)), 'warm'), cam: { x: mix(520, 1200, k), y: 610, z: 1.4 } }; }]]),
  3: (t, d, at) => shots(t, d, [
    [0, () => dad(t)],
    [at('تطالع') - .05, (q, l) => { const b = at('بعدين') - .1, c = at('وترجعه'); return { L: lit([place('corridor')], me(1200, 1010, 1.35, t < b ? { face: 'deadpan', pose: 'phone', inHand: hold(P.phone) } : t < c ? { face: 'lookL', pose: 'shrug', inHand: hold(P.phone) } : { face: 'confident', pose: 'down' }), 'warm'), cam: { x: 1200, y: 560, z: mix(1.75, 1.95, ez(q, 0, l)) } }; }]]),
  66: (t, d, at) => second ? SCENES66(t, d, at) : ({ ...dad(t, mix(1.15, 1.5, ez(t, at('والاسم'), at('أبوي') + .3))), nocap: 1 }),
  4: (t, d, at) => { const p = ez(t, .5, 1.7), inn = [place('lift'), svg(oldBack(960, 960, 1.35))], a = at('وفيه') - .1, u = t > GAP4[0] + .1 ? t - GAP4[1] + GAP4[0] : t; return shots(t, d, [
    [0, () => ({ L: outer(p, inn, { people: meBack(330, 1100, 1.6, {}, 'rR') }), cam: { x: mix(780, 960, ez(u, .8, d - .4)), y: 560, z: mix(1.08, 1.7, ez(u, a, d - .4)) } })]]); },
  5: (t, d, at) => { const caps = SCENES5; return t < at('كابه') - .05 ? { L: lift(oldBack(1240, 930, 1.45) + me(mix(200, 700, ez(t, 0, 1.2)), 990, 1.5, { turn: .8, walk: t < 1.2 ? t * 2 : null, pose: 'down', face: t < at('وتلاحظ') ? 'confident' : 'lookR' }), 'warm'), cam: { x: 940, y: 540, z: mix(1.2, 1.4, ez(t, at('وتلاحظ') - .3, at('وتلاحظ') + .8)) } } : caps(t, d, at); },
  6: (t, d, at) => { const e = at.end('شريته') + .05, y = at('يقول') - .05; if (t > e) return { L: lift(me(960, 990, 1.5, { pose: 'down', face: 'surprised' }), 'warm'), cam: { x: 960, y: 430, z: mix(1.9, 2.4, ez(t, e, d)) }, cutT: t - e }; return { L: lift(oldBack(1240, 930, 1.45) + me(700, 990, 1.5, { turn: .7, pose: t < y ? 'point' : 'down', face: t < y ? 'laughing' : t < e ? 'confident' : 'surprised' }), 'warm'), cam: { x: 960, y: 540, z: mix(1.4, 1.6, ez(t, y, e)) } }; },
  8: (t, d, at) => { const e = at.end('سنة') + .05; return shots(t, d, [
    [0, () => ({ L: lift(me(700, 990, 1.5, { turn: .6, pose: 'point', face: 'worried' }) + older(1280, 960, 1.5, { turn: -.8, pose: 'down', face: 'worried' }), 'warm'), cam: { x: 960, y: 540, z: 1.35 } })],
    [at('يقول') - .05, (q) => ({ L: lift(older(960, 990, 1.55, { pose: 'down', face: 'worried' }), 'warm'), cam: { x: 960, y: 440, z: mix(1.8, 2.4, ez(q, 0, 3)) } })],
    [e, () => ({ L: lift(me(660, 990, 1.5, { turn: .75, pose: 'hold', face: 'surprised' }) + older(1280, 960, 1.5, { turn: -.75, pose: 'down', face: 'worried' }), 'warm'), cam: { x: 960, y: 540, z: 1.35 } })]]); },
});
// Shots that stood almost still get a slow push in.
const push = (n, k, sway = 0) => { const old = SCENES[n]; SCENES[n] = (t, d, at) => { const f = old(t, d, at), q = f.cutT ?? t, c = f.cam || {}; return { ...f, cam: { ...c, x: (c.x ?? 960) + sway * Math.sin(q * 1.1), y: c.y ?? 540, z: (c.z || 1) * (1 + k * Math.min(q, 5)) } }; }; };
for (const [n, k] of [[2, .03], [59, .05], [63, .045], [80, .045]]) push(n, k);
// His father sits in his chair, smiling, and slowly he is not there: grey on floor seven, golden in the end.
const gone = (t, from, to, s) => { const u = cl((t - from) / (to - from)); return op(1 - u * u * (3 - 2 * u), s) + N(16, (i) => { const k = cl((t - from - i * .05) / 2.2); return k <= 0 || k >= 1 ? '' : `<circle cx="${F(1330 + (i * 67) % 230 + 24 * Math.sin(t * 2 + i))}" cy="${F(820 - (i * 43) % 330 - 330 * k)}" r="${5 + i % 4 * 2}" fill="#FFE9A8" opacity="${F(.9 * Math.sin(Math.PI * k))}"/>`; }); };
SCENES[58] = (t, d, at) => ({ L: H.room(t, '', { gray: 1, on: 0, alive: 0, night: 0, meal: 0, seat: H.G(gone(t, at('أبوك'), at('فاضي') + .5, seatAbu(1440, 950, 1.3, { arms: 'hug', face: 'smile' }))) }), cam: { x: 1440, y: 660, z: 1.6 + .05 * t } });
{ const old = SCENES[95]; SCENES[95] = (t, d, at) => t >= at('بس') - .2 ? old(t, d, at) : { L: H.room(t, '', { night: 0, on: 0, meal: 0, things: 1, light: 'gold', seat: gone(t, at('سبع'), at('فاضي') + .1, seatAbu(1440, 950, 1.3, { arms: 'hug', face: 'smile' })) }), cam: { x: 1440, y: 660, z: 1.5 + .05 * t } }; }
{ const old = SCENES[12]; SCENES[12] = (t, d, at) => t < at('وتختفي') - .05 ? { ...SCENES[11](.88 + t - .76 - 55 / FPS, S(11).dur, S(11).at), nocap: 1 } : old(t, d, at); }  // he blushes a moment longer, then the buttons change
{ const old = SCENES[98]; SCENES[98] = (t, d, at) => { const a = at.end('الحين') + .55, f = old(t, d + 2, at); return t < a ? f : { ...f, nocap: 1, over: put(960, 1010, .9 + .1 * cl((t - a) / .15), 0, txt(0, 0, 84, 'لا تقول «بعدين» لأحد يحبك', '#FFE27A', 26)) + (f.over || '') }; }; }
// "And he looks at the ground": the picture goes down with his eyes, to his shoes; the second time a tear falls.
const ground = (t, a, cry) => { const k = ez(t, a, a + .85), q = t - a, f = cl((q - .55) / .5); return { L: lift(older(960, 990, 1.55, { turn: -.3, pose: 'down', face: 'sad', headRot: -13 * ez(t, a - .1, a + .45) }) + (cry && q > .55 && f < 1 ? put(860, mix(560, 985, f * f), 2.2, 0, `<path d="M0 -16 Q-9 2 0 9 Q9 2 0 -16 Z" fill="#5BB8FF" stroke="#1B1A22" stroke-width="3.5"/>`) : '') + (cry && f >= 1 ? `<ellipse cx="860" cy="1000" rx="${F(20 + 60 * cl((q - 1.05) / .4))}" ry="${F(5 + 13 * cl((q - 1.05) / .4))}" fill="#8FD0FF" opacity=".8"/>` : ''), cry ? 'cold' : 'warm', cry ? { k: .7 } : { k: 1 }), cam: { x: mix(950, 940, k), y: mix(460, 850, k), z: mix(1.95, 2.25, k) + .06 * q }, cutT: 9 }; };
for (const [n, cry] of [[15, 0], [43, 1]]) { const old = SCENES[n]; SCENES[n] = (t, d, at) => { const a = at('ويطالع') - .05; return t < a || (cry && t > at('مرة') - .05) ? old(t, d, at) : ground(t, a, cry); }; }
for (const n of [1, 5, 7, 31, 35, 39, 42, 57, 60, 61, 65, 68, 76, 77, 79, 81, 83, 84, 87, 92, 94]) push(n, .04, 14);  // no shot stands still
push(5, .035, 26); push(66, .06, 22); push(74, .05, 20); push(98, .006, 16);
let second = false; const SCENES66 = require('./part5')[66], SCENES5 = require('./part1')[5], at = (n, w, k) => S(n).at(w, k);
// The order of the pieces: [scene, from, to] in seconds inside that scene. "The name... my father" is said at the first call.
const all = (n) => [n, 0, S(n).dur], cut3 = (at(3, 'تطالع') + S(3).at.end('يدق')) / 2 + .02;
// The recording leaves up to two silent seconds between scenes, which looked like a freeze: a scene starts .15 s before its first word
// and ends soon after its last one. Only the sad moments keep a longer breath.
const REST = { 1: .4, 8: .45, 54: .25, 56: .45, 57: .45, 58: 1.3, 59: .5, 60: .4, 61: .45, 62: .45, 63: .45, 65: .7, 660: .6, 75: .35, 76: .4, 78: .75, 79: .45, 80: .5, 81: .55, 83: .5, 84: .6, 89: .5, 90: .5, 94: .5, 95: 1.1, 98: 9 };
const tight = ([n, a, b]) => { const w = S(n).words; return [n, a === 0 ? Math.max(0, w[0][1] - (n === 78 ? 9 : n === 56 ? .5 : .15)) : a, b === S(n).dur ? Math.min(b, w.at(-1)[2] + (REST[n] ?? .32)) : b]; };
const MORE = 2;  // the last picture stays a little longer, for the moral of the story
const PLAY = [all(1), all(2), [3, 0, cut3], [66, at(66, 'والاسم') - .08, S(66).at.end('أبوي') + .45], [3, cut3, S(3).dur], [4, 0, GAP4[0]], [4, GAP4[1], S(4).dur], ...[5, 6, 7, 8, 10].map(all), [11, 0, .88], [12, .76 + 55 / FPS, S(12).dur], all(13),
  // Floor seven is forbidden; the wedding, his wife and his girl; my father calls again; the baby and the empty chair.
  [15, at(15, 'الدور') - .1, S(15).at.end('ليش') + .1], [15, at(15, 'ما') - .1, S(15).at.end('يرد') + .06], [15, at(15, 'ويطالع') - .05, S(15).at.end('الأرض') + .2], ...[30, 31, 34, 35, 39, 40].map(all), [42, 0, 7.49], [43, 0, S(43).at.end('ناقص') + .1], [43, at(43, 'ويطالع') - .05, S(43).at.end('ثانية') + .25], all(54),
  // His father's house; going down; he answers; dinner; Joud in his arms; no call left unanswered; and you?
  all(55), [56, .665 + 67 / FPS, S(56).dur], ...[57, 58, 59, 60, 61, 62].map(all), [63, 0, S(63).at.end('أسمعها') + .12], [63, at(63, 'ما') - .36, S(63).dur], all(64), all(65), [660, 0, S(66).dur], ...[67, 68, 74, 75].map(all), [76, 0, S(76).at.end('ظلام') + .12], [76, at(76, 'وفي') - .2, S(76).dur], ...[77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87].map(all), [88, 0, 1.3], [88, at(88, 'وألذ') - .09, S(88).dur], ...[89, 90, 92, 94].map(all), [95, 0, S(95).at.end('فاضي') + .3], [95, at(95, 'بس') - .2, S(95).dur], [98, 0, 4.4], [98, 4.98, 6.93], [98, 7.4, S(98).dur + MORE]].map(tight).map(([n, a, b]) => [n, +a.toFixed(3), +(a + Math.round((b - a) * FPS) / FPS).toFixed(3)]);
let q = 0; const LIST = PLAY.map(([n, a, b]) => { const o = { n, a, b, out: +q.toFixed(4), src: S(n).start + a }; q += b - a; return o; }), END = q;
// A small sign says which year we are in, so nobody gets lost.
const YEARS = { 30: 'بعد ٤ سنين', 31: 'بعد ٤ سنين', 42: 'بعد ٦ سنين', 43: 'بعد ٦ سنين', 56: 'بعد ٧ سنين', 57: 'بعد ٧ سنين', 58: 'بعد ٧ سنين', 59: 'بعد ٧ سنين', 85: 'الليلة نفسها', 94: 'بعد ٦ سنين', 95: 'بعد ٧ سنين' };
const TAG = (n, t) => { if (!YEARS[n] || (n === 30 && t < at(30, 'عرس')) || (n === 42 && t < at(42, 'مستشفى')) || (n === 43 && t > at(43, 'تسأل') - .1)) return ''; return put(1650, 96, 1, 0, R(-190, -52, 380, 104, '#1E1B2E', 6, 30) + txt(0, 20, 58, YEARS[n], '#FFD95E')); };
const shot = (i) => { const t = (i + .02) / FPS, p = LIST.findLast((x) => x.out <= t); second = p.n === 660; const f = frame(p.src + t - p.out), g = TAG(p.n, t - p.out + p.a); return g ? { ...f, over: f.over + g } : f; };
module.exports = { hold };
if (require.main === module) (async () => { const A = process.argv; fs.writeFileSync(__dirname + '/calm.json', JSON.stringify(LIST)); console.log(LIST.length, 'pieces', END.toFixed(2), 's'); if (A[2] === '--list') return;
  const n = Math.round(END * FPS), only = A[2] === '--frames' ? JSON.parse(fs.readFileSync(A[4])).flatMap((j, i) => j === null ? [i] : []) : null, still = A[2] === '--stills' || !!only, out = path.resolve(A[still ? 3 : 2]); if (still) fs.mkdirSync(out, { recursive: true });
  const parts = await Promise.all([0, 1, 2, 3].map(async (k) => { const b = await chromium.launch(), p = await open(b), c = await p.context().newCDPSession(p), snap = async (i) => { await p.evaluate((f) => window.show(f), shot(i)); return Buffer.from((await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true })).data, 'base64'); };
    if (only) { for (let j = k; j < only.length; j += 4) fs.writeFileSync(`${out}/${String(only[j]).padStart(5, '0')}.jpg`, await snap(only[j])); await b.close(); return; }
    if (still) { const g = +A[5] || 30, i0 = Math.round((+A[4] || 0) * FPS); for (let i = i0 + k * g; i < n; i += 4 * g) fs.writeFileSync(`${out}/${String(i).padStart(5, '0')}.jpg`, await snap(i)); await b.close(); return; }
    const f = `${out}-${k}.mp4`, ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', f], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = Math.floor(n * k / 4); i < Math.floor(n * (k + 1) / 4); i++) if (!ff.stdin.write(await snap(i))) await new Promise((r) => ff.stdin.once('drain', r));
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); return f; }));
  if (!still) { fs.writeFileSync(out + '.txt', parts.map((f) => `file '${f}'`).join('\n')); require('child_process').execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', out + '.txt', '-c', 'copy', out]); [out + '.txt', ...parts].forEach((f) => fs.unlinkSync(f)); }
})();
