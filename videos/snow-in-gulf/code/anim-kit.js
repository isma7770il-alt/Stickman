// Shared animation helpers for the vertical (Shorts) and horizontal versions.
const { line, g, stiko } = require('./lib');
const P = require('./props');
const { person } = require('./people');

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
let FW = 1080, FH = 1920;
const setFrame = (w, h) => { FW = w; FH = h; };
const cam = (k, cx, cy, body) => g(`translate(${FW / 2} ${FH / 2}) scale(${k}) translate(${-cx} ${-cy})`, body);

// Seeded random numbers so every frame agrees on the flakes.
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function snow(t, n = 22, seed = 7, big = 1) {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const x0 = r() * FW, y0 = r() * (FH + 200), sp = 90 + r() * 110, sc = (0.45 + r() * 0.6) * big, rot = r() * 60, ph = r();
    const y = ((y0 + sp * t) % (FH + 200)) - 100;
    s += P.flake(x0 + wave(t, 0.25, 26, ph), y, sc, rot + t * 35);
  }
  return s;
}

module.exports = { clamp, seg, lerp, E, wave, bounce, at, scaleAt, rotAt, fade, stikoOn, personOn, shadow, shiverMark, blinkOn, setFrame, cam, rng, snow };
