// Writes cuts.json: when every shot starts, for the sound. Usage: node cuts.js
const { T, frame } = require('./film'), out = []; for (const s of T) for (let q = 0, last = 1e9; q < s.dur; q += 1 / 30) { const c = frame(s.start + q).ct; if (c < last - 1e-6) out.push([s.n, +(s.start + q - c).toFixed(3)]); last = c; }
require('fs').writeFileSync(__dirname + '/cuts.json', JSON.stringify(out)); console.log(out.length, 'shots');
