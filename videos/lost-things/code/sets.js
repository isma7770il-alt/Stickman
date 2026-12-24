// Places with their light, as layers for film.js: ['img', name, {x,y,s,r,o}], ['svg', markup], ['mul'|'scr', css background, opacity].
const K = require('./kit'), { W, H, INK, st, put, F, mix, cl, ez, wob, line, op, glow, rng } = K, SIZE = require('./plates/size.json');
const img = (n, o = {}) => ['img', n, o], svg = (s) => ['svg', s], place = (n) => img(n, { x: -240, y: -135 });
const px = (x, y) => `${x + 240}px ${y + 135}px`;
const LIGHT = {
  morning: { sky: ['#8FD3F5', '#DDF3FA'], mul: 'linear-gradient(#FFF8EA,#F6E3DC)', scr: `radial-gradient(circle at ${px(280, 380)},rgba(255,232,170,.55),rgba(255,214,140,0) 900px)` },
  afternoon: { sky: ['#F9C97A', '#FBE6B4'], mul: 'linear-gradient(#FFE2B4,#E8B39C)', scr: `radial-gradient(circle at ${px(280, 380)},rgba(255,190,90,.6),rgba(255,170,90,0) 1000px)` },
  sunset: { sky: ['#F08E86', '#FFC98C'], mul: 'linear-gradient(#F6CDB2,#B394C2)', scr: `radial-gradient(circle at ${px(280, 380)},rgba(255,140,90,.55),rgba(255,120,90,0) 900px)` },
  night: { sky: ['#141A44', '#33407E'], mul: `radial-gradient(circle at ${px(960, 760)},#D9B6B0 0,#8C74AE 420px,#4A4284 900px,#2B2760 1500px)`, scr: `radial-gradient(ellipse 620px 300px at ${px(960, 885)},rgba(255,206,120,.5),rgba(255,180,90,0))` },
  gold: { sky: ['#141A44', '#33407E'], mul: `radial-gradient(circle at ${px(960, 700)},#FFF3DC 0,#E0B0A8 480px,#8068A8 1000px,#3E3878 1650px)`, scr: `radial-gradient(circle at ${px(960, 640)},rgba(255,214,130,.8),rgba(255,176,84,.35) 420px,rgba(255,160,80,0) 1050px)` },
  dawn: { sky: ['#8E86C8', '#F6B49A'], mul: 'linear-gradient(#C9B4DE,#E9B7AC)', scr: `radial-gradient(circle at ${px(280, 380)},rgba(255,190,160,.55),rgba(255,170,150,0) 1000px)` },
  sunrise: { sky: ['#FBD48A', '#FFF1C9'], mul: 'linear-gradient(#FFF4DE,#FFE0C0)', scr: `radial-gradient(circle at ${px(280, 380)},rgba(255,226,140,.95),rgba(255,206,120,.3) 600px,rgba(255,200,120,0) 1500px)` },
};
const lit = (time, o = 1, extra = 1) => [['mul', LIGHT[time].mul, o], ['scr', LIGHT[time].scr, o * extra]];
const sky = (time, x = -240, y = -135, w = 2400, h = 1350, id = 's') => { const [a, b] = LIGHT[time].sky; return `<defs><linearGradient id="${id}${time}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}${time})"/>`; };
const D = { x: 790, y: 310, w: 340, h: 570, hx: 1130, cx: 960 }; // the doorway; hinge on the right
// The door itself: p 0 shut, 1 wide open (into the room).
const leaf = (p, shake = 0) => { const th = p * 1.95, ex = D.hx - D.w * Math.cos(th) + shake, k = Math.sin(th) * 46, X = (u) => mix(D.hx, ex, u), T = (u) => D.y - k * u, B = (u) => D.y + D.h + k * u * 1.7, q = (u1, u2, v1, v2) => { const yy = (u, v) => mix(T(u), B(u), v); return `M${F(X(u1))} ${F(yy(u1, v1))} L${F(X(u2))} ${F(yy(u2, v1))} L${F(X(u2))} ${F(yy(u2, v2))} L${F(X(u1))} ${F(yy(u1, v2))} Z`; };
  return `<path d="${q(0, 1, 0, 1)}" fill="${p > .52 ? '#7E4A30' : '#A5694A'}" ${st(9)}/><path d="${q(.14, .84, .07, .44)} ${q(.14, .84, .54, .93)}" fill="${p > .52 ? '#6C3D27' : '#8E5638'}" ${st(6)}/><circle cx="${F(X(.91))}" cy="${F(mix(T(.91), B(.91), .51))}" r="17" fill="#F2C33C" ${st(6)}/>`; };
const OUT = { // what is seen through the open door
  day: (time) => sky(time, D.x, D.y, D.w, D.h, 'd') + `<path d="M${D.x} 700 Q880 660 960 690 T${D.hx} 680 V880 H${D.x} Z" fill="#8CBF6B" ${st(6)}/><path d="M930 700 H1000 L1080 880 H840 Z" fill="#D8CDB8" ${st(6)}/>`,
  gold: () => `<defs><radialGradient id="og" cy=".5" r=".75"><stop stop-color="#FFFDF0"/><stop offset=".5" stop-color="#FFE196"/><stop offset="1" stop-color="#F5A545"/></radialGradient></defs><rect x="${D.x}" y="${D.y}" width="${D.w}" height="${D.h}" fill="url(#og)"/>`,
  night: (time) => sky('night', D.x, D.y, D.w, D.h, 'd') + `<path d="M${D.x} 720 Q880 680 960 710 T${D.hx} 700 V880 H${D.x} Z" fill="#3D5B6B" ${st(6)}/><circle cx="1050" cy="400" r="30" fill="#F6EBC0"/>`,
};
// Knocks: how far the door jumps now, for knocks at these times.
const shakeAt = (t, ks, a = 7) => ks.reduce((s, k) => t >= k && t < k + .22 ? s + a * Math.sin((t - k) * 70) * (1 - (t - k) / .22) : s, 0), ringAt = (t, ks) => ks.reduce((s, k) => t >= k && t < k + .3 ? Math.max(s, 1 - (t - k) / .3) : s, 0);
const HOUR = { morning: 8, afternoon: 4, sunset: 6.5, night: 11.97, gold: 12.05, dawn: 5, sunrise: 6 }, hands = (h, x = 960, y = 200, s = 1) => put(x, y, s, 0, `<path d="M0 0 V-36" ${st(11)} transform="rotate(${F(h * 30)})"/><path d="M0 0 V-54" ${st(6)} transform="rotate(${F(h * 360 % 360)})"/><circle r="7" fill="#E8453C"/>`);
function room({ time = 'morning', door = 0, out = '', behind = '', knocks = [], t = 0, heapL = 0, heapR = 0, back = '', light = 1, under = 0, onDoor = '', full = 0 } = {}) {
  const o = out || (time === 'gold' ? 'gold' : time === 'night' ? 'night' : 'day'), k = ringAt(t, knocks);
  return [svg(sky(time) + (time === 'night' || time === 'gold' ? `<circle cx="360" cy="320" r="34" fill="#F6EBC0"/>` : time === 'sunrise' || time === 'dawn' ? `<circle cx="290" cy="${time === 'dawn' ? 540 : 430}" r="60" fill="#FFF6D0"/>` : `<g fill="#fff" opacity=".9"><ellipse cx="230" cy="330" rx="56" ry="20"/><ellipse cx="380" cy="450" rx="46" ry="16"/></g>`) + (door > 0 ? OUT[o](time) + behind : '')), place(process.env.SHORT && !full ? 'entry' : 'room'),
    svg(hands(HOUR[time]) + (under ? `<rect x="${D.x + 6}" y="872" width="${D.w - 12}" height="10" fill="#FFE7A8"/>` : '') + leaf(door, shakeAt(t, knocks)) + onDoor + (k ? K.knockLines(D.cx, 560, k) : '')), ...(back ? [svg(back)] : []),
    ...(heapL ? [img('heapL', { x: -150 - 700 * (1 - heapL), y: -60 + 300 * (1 - heapL) })] : []), ...(heapR ? [img('heapR', { x: 1160 + 700 * (1 - heapR), y: -60 + 300 * (1 - heapR) })] : []), ...lit(time, light)];
}
// Something comes in: the door opens (from time t0), it is seen standing outside, then it steps into the room.
const enter = (q, t0, x, y, s, draw, s0 = .74) => { const o = ez(q, t0, t0 + .3), u = ez(q, t0 + .3, t0 + .62); return { door: o, behind: o < 1 ? draw(960, 872, s * s0) : '', front: o < 1 ? '' : draw(mix(960, x, u), mix(872, y, u) - 50 * Math.sin(u * 3.14), s * mix(s0, 1, u)) }; };
const street = (time) => [svg(sky(time) + `<g fill="#fff" opacity=".8"><ellipse cx="1300" cy="210" rx="130" ry="34"/><ellipse cx="1390" cy="184" rx="80" ry="34"/><ellipse cx="1760" cy="330" rx="110" ry="26"/></g>`), place('street'), ...lit(time)];
const other = (n, time = 'morning', back = '') => [svg(sky(time) + back), place(n), ['mul', LIGHT[time].mul, 1], ['scr', LIGHT[time].scr, .6]];
const flat = (a, b, t = 0, c = '#fff') => [svg(`<defs><radialGradient id="ff" gradientUnits="userSpaceOnUse" cx="960" cy="540" r="1150"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><rect x="-300" y="-200" width="2520" height="1480" fill="url(#ff)"/>` + K.rays(t, c))];
// Shots inside one scene: [[from, fn(local time, length)], ...]. A shot too short to be read joins the one before it.
const MIN = process.env.SHORT ? 1.35 : 1.1, calm = (list, dur) => { list = list.map((x) => [...x]); for (;;) { let k = -1, m = MIN; list.forEach((x, i) => { const l = (list[i + 1] ? list[i + 1][0] : dur) - x[0]; if (i && !x[2] && l < m) { m = l; k = i; } }); if (k < 0 || list.length < 2) return list; list.splice(k, 1); } };
// Every picture keeps moving: the camera never stands quite still, however long the shot.
const shots = (t, dur, list) => { list = calm(list, dur); let i = list.length - 1; while (i > 0 && t < list[i][0]) i--; const a = list[i][0], b = list[i + 1] ? list[i + 1][0] : dur; const r = list[i][1](t - a, b - a), c = r.cam || {}; return { ...r, cam: { ...c, z: (c.z || 1) * (1 + .055 * (1 - Math.exp(-(t - a) / 2.6))) }, cutT: t - a }; };
module.exports = { enter, hands, img, svg, place, LIGHT, lit, sky, D, leaf, OUT, shakeAt, ringAt, room, street, other, flat, shots, SIZE };
