// Places with their light, as layers for film.js: ['img', name, {x,y,s,r,o,f}], ['svg', markup], ['mul'|'scr', css background, opacity].
const K = require('./kit'), { W, H, INK, C, st, put, F, N, R, AR, J, mix, cl, ez, pop, wob, line, op, glow, txt, P } = K, SIZE = require('./plates/size.json');
const img = (n, o = {}) => ['img', n, o], svg = (s) => ['svg', s], place = (n, f = '') => img(n, { x: -240, y: -135, f });
const px = (x, y) => `${x + 540}px ${y + 435}px`, rad = (x, y, ...s) => `radial-gradient(circle at ${px(x, y)},${s.join(',')})`;
const LIGHT = {
  day: { mul: 'linear-gradient(#FFFDF6,#F6E9E4)', scr: rad(400, 200, 'rgba(255,240,200,.35)', 'rgba(255,230,180,0) 1000px'), on: 0 },
  warm: { mul: 'linear-gradient(#FFF8E6,#F0D6C4)', scr: rad(960, -60, 'rgba(255,224,140,.4)', 'rgba(255,206,120,0) 760px'), on: .3 },
  gold: { mul: rad(960, 640, '#FFF6E2 0', '#F2CDA6 640px', '#A8788C 1500px'), scr: rad(960, 560, 'rgba(255,206,120,.26)', 'rgba(255,180,90,0) 1000px'), on: .5 },
  red: { mul: rad(960, 380, '#FF9A84 0', '#C2405A 560px', '#4E1838 1250px'), scr: rad(960, 40, 'rgba(255,60,40,.42)', 'rgba(255,40,30,0) 900px'), on: .8 },
  dark: { mul: rad(960, 560, '#8E86B8 0', '#4A4272 420px', '#1D1836 1100px'), scr: rad(960, 600, 'rgba(120,150,255,.12)', 'rgba(90,110,255,0) 700px'), on: .75 },
  black: { mul: 'linear-gradient(#14101F,#0E0B18)', scr: 'none', on: 1 },
  cold: { mul: 'linear-gradient(#C9D8F6,#8FA4D8)', scr: rad(1500, 250, 'rgba(150,190,255,.3)', 'rgba(120,160,255,0) 900px'), on: .7 },
  gray: { mul: rad(960, 600, '#F2F2F4 0', '#B9BAC2 700px', '#6E7080 1500px'), scr: rad(1490, 300, 'rgba(255,255,255,.28)', 'rgba(255,255,255,0) 700px'), on: .6 },
  night: { mul: rad(960, 600, '#D8D4F2 0', '#8C88C4 700px', '#4A4684 1500px'), scr: 'none', on: .55 },
  none: { mul: '#fff', scr: 'none', on: 0 },
};
// A place, the people in it, and one light over both.
const lit = (back, people, light = 'day', { k = 1, on, front = '' } = {}) => { const l = LIGHT[light]; return [...back, ['mul', l.mul, k], svg(people), ...((on ?? l.on) ? [['mul', l.mul, k * (on ?? l.on)]] : []), ...(l.scr === 'none' ? [] : [['scr', l.scr, k]]), ...(front ? [svg(front)] : [])]; };
// The same layers, smaller, somewhere else (what is seen through a door).
const nest = (L, k, x, y) => L.filter((l) => l[0] === 'img' || l[0] === 'svg').map((l) => l[0] === 'svg' ? svg(`<g transform="translate(${F(x)} ${F(y)}) scale(${F(k)})">${l[1]}</g>`) : img(l[1], { ...l[2], x: x + k * (l[2].x || 0), y: y + k * (l[2].y || 0), s: k * (l[2].s || 1) }));
const lift = (people, light = 'warm', o = {}) => lit([place('lift'), ...(o.back ? [svg(o.back)] : [])], people, light, o);
// ---------- the doors ----------
const leaves = (p, a = '#D8DCE6', b = '#AEB6C8') => { const w = 340 * (1 - p); return [0, 1].map((m) => { const x = m ? 1300 - w : 620; return w < 2 ? '' : R(x, 104, w, 762, m ? b : a, 8) + R(x + w * .2, 170, Math.max(0, w * .6), 620, m ? '#9EA7BC' : '#C6CCDA', 5, 8); }).join(''); };
const BTN = (i) => ({ c: 3 - (i - 1) % 4, r: 4 - Math.floor((i - 1) / 4) }); // number 1 is at the bottom right, 20 at the top left
const small = (on) => N(20, (j) => { const { c, r } = BTN(j + 1), v = on(j + 1); return `<circle cx="${1506 + c * 46}" cy="${300 + r * 104}" r="17" fill="${v ? '#FFE9A0' : '#7A6E5A'}" ${st(5)}/>` + (v ? glow(1506 + c * 46, 300 + r * 104, 40, .7 * v) : ''); });
const allBut7 = (n) => n === 7 ? 0 : 1;
// Seen from inside the lift: p how far the doors are open, beyond: the layers behind them, num: the floor on the little screen.
const doors = (p, beyond = [], { num = '', on = allBut7, people = '', light = 'warm', k = 1, front = '', numc = '#FF8A5C', shine = 1 } = {}) => lit([...(p > 0 ? [svg(R(560, 60, 800, 850, '#1B1430')), ...nest(beyond, .72, 269, 133)] : []), svg(leaves(p)), place('inside'), svg(txt(960, 2, 74, typeof num === 'number' ? AR(num) : num, numc) + small(on) + (p > .02 && shine ? op(p * .8, `<path d="M620 890 H1300 L1560 1215 H360 Z" fill="#FFF3C0" opacity=".3"/>`) : ''))], people, light, { k, front });
// Seen from the hall of the building.
const outer = (p, beyond = [], { num = 3, people = '', light = 'warm' } = {}) => lit([...(p > 0 ? [svg(R(560, 60, 800, 850, '#1B1430')), ...nest(beyond, .72, 269, 133)] : []), svg(leaves(p, '#C9D0DC', '#B4BCCB')), place('outside'), svg(txt(960, -8, 70, typeof num === 'number' ? AR(num) : num, '#FF8A5C'))], people, light);
// ---------- buttons, close ----------
const finger = (x, y, { col = C.PURPLE, r = 0, s = 1, skin = '#fff' } = {}) => put(x, y, s, r, `<path d="M330 420 L620 760" ${st(230)}/><path d="M330 420 L620 760" stroke="${col}" stroke-width="206" stroke-linecap="round"/><path d="M150 190 Q110 250 170 330 Q240 430 340 400 Q420 350 380 260 Q330 160 250 150 Z" fill="${skin}" ${st(12)}/><path d="M34 34 L210 226" ${st(96)}/><path d="M34 34 L210 226" stroke="${skin}" stroke-width="72" stroke-linecap="round"/><path d="M168 262 Q210 230 250 262 M196 318 Q236 280 280 306 M240 366 Q276 330 316 348" fill="none" ${st(9)}/><path d="M12 30 Q14 8 38 10" fill="none" stroke="#D9D6E2" stroke-width="8" stroke-linecap="round"/>`);
const at20 = (n) => { const { c, r } = BTN(n); return [510 + c * 300, -10 + r * 250]; };
const button = (x, y, n, on = 1, down = 0, r = 92, dead = 0) => glow(x, y, 210, on * .8) + `<circle cx="${x}" cy="${y + 8}" r="${r + 10}" fill="#8A6A2E" ${st(8)}/><circle cx="${x}" cy="${y + 6 * down}" r="${r - 5 * down}" fill="${dead ? '#8A8480' : on > .5 ? '#FFE48F' : '#C2AB77'}" ${st(8)}/>` + (dead ? '' : `<path d="M${x - r * .6} ${y - r * .42} Q${x} ${y - r * .95} ${x + r * .6} ${y - r * .42}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity="${F(.3 + .5 * on)}"/>`) + txt(x, y + r * .36 + 6 * down, r * 1.05, AR(n), dead ? '#5A5552' : '#5B3A12');
// The whole panel, 1500 wide; move the camera to look at one button. on(n): its light, flip(n): 0..1 turning over from the old buttons.
const panel = (on = allBut7, { down = 0, q = 0, flip, over = '', dead = (n) => n === 7 } = {}) => R(-400, -400, 2800, 2000, '#6BA893') + N(9, (i) => R(-380 + i * 310, -380, 290, 1900, '#7FB8A3', 7, 12)) + R(300, -180, 1320, 1330, '#E8C46A', 14, 40) + R(330, -150, 1260, 1270, 'none', 5, 30) + N(20, (j) => { const n = j + 1, [x, y] = at20(n), f = flip ? flip(n) : 1; if (f <= 0) return `<circle cx="${x}" cy="${y}" r="70" fill="#5F6B7A" ${st(8)}/>${txt(x, y + 24, 66, AR((n - 1) % 5 + 1), '#C9CEDC')}`; const sx = Math.abs(Math.cos(Math.PI * f)); return f < 1 ? `<g transform="translate(${x} 0) scale(${F(Math.max(.04, sx))} 1) translate(${-x} 0)">${f < .5 ? `<circle cx="${x}" cy="${y}" r="70" fill="#5F6B7A" ${st(8)}/>` : button(x, y, n, dead(n) ? 0 : 1, 0, 92, dead(n))}</g>` : button(x, y, n, dead(n) ? 0 : on(n), n === down ? q : 0, 92, dead(n)); }) + over;
// One number is pressed: the finger comes, the button goes down and lights up. Lasts about l seconds.
const press = (n, q, l = .9, { on = () => .45, col = C.PURPLE, dead } = {}) => { const [x, y] = at20(n), k = ez(q, .05, l * .5), d = ez(q, l * .45, l * .6) * (1 - .5 * ez(q, l * .8, l)); return { L: [svg(panel((m) => m === n ? (d > .5 ? 1 : .45) : on(m), { down: n, q: d, ...(dead ? { dead } : {}) }) + (d > .5 ? glow(x, y, 330, .6) : '') + finger(mix(x + 420, x + 8, k), mix(y + 520, y + 22 + 6 * d, k), { col })), ['mul', LIGHT.warm.mul, 1]], cam: { x: x + 60, y: y + 40, z: 1.55 }, free: 1 }; };
const flat = (a, b, t = 0, c = '#fff') => [svg(`<defs><radialGradient id="ff" gradientUnits="userSpaceOnUse" cx="960" cy="540" r="1150"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><rect x="-400" y="-300" width="2720" height="1680" fill="url(#ff)"/>` + (c ? K.rays(t, c) : ''))];
// Shots inside one scene: [[from, fn(local time, length), keep], ...]. A shot too short to be read joins the one before it.
const MIN = .95, calm = (list, dur) => { list = list.map((x) => [...x]); for (;;) { let k = -1, m = MIN; list.forEach((x, i) => { const l = (list[i + 1] ? list[i + 1][0] : dur) - x[0]; if (i && !x[2] && l < m) { m = l; k = i; } }); if (k < 0 || list.length < 2) return list; list.splice(k, 1); } };
// Every picture keeps moving: the camera never stands quite still, however long the shot.
const shots = (t, dur, list) => { list = calm(list, dur); let i = list.length - 1; while (i > 0 && t < list[i][0]) i--; const a = list[i][0], b = list[i + 1] ? list[i + 1][0] : dur; const r = list[i][1](t - a, b - a), c = r.cam || {}; return { ...r, cam: { ...c, z: (c.z || 1) * (1 + .05 * (1 - Math.exp(-(t - a) / 2.6))) }, cutT: t - a }; };
// A floor: the number is pressed, the doors open on the place, and we go in. rest: the shots inside.
const floor = (t, d, at, n, word, beyond, rest, { closed = 0, light = 'warm', col } = {}) => { const e = at.end(word); return shots(t, d, [
  ...(closed ? [] : [[0, (q, l) => press(n, q, l), 1]]),
  [closed ? 0 : e - .1, (q, l) => { const p = ez(q, closed ? e * .4 : .05, (closed ? e * .4 : .05) + .55); return { L: doors(p, beyond, { num: n, light, on: (m) => m === n ? 1 : m === 7 ? 0 : .6 }), cam: { x: 960, y: mix(500, 470, ez(q, 0, l)), z: mix(1.12, 1.95, ez(q, closed ? e * .3 : .1, l)) } }; }, 1], ...rest]); };
module.exports = { img, svg, place, LIGHT, lit, nest, lift, doors, outer, leaves, finger, button, panel, press, at20, allBut7, flat, shots, floor, SIZE };
