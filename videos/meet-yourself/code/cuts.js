// Writes cuts.json: when every shot starts, for the sound. Usage: node cuts.js
const { T, frame } = require('./film'), out = [];
for (const s of T) { let last = 1e9, prev = ''; for (let q = 0; q < s.dur; q += 1 / 30) { const f = frame(s.start + q); if (f.ct < last - 1e-6) out.push([s.n, +(s.start + q - f.ct).toFixed(3)]); last = f.ct; } }
require('fs').writeFileSync(__dirname + '/cuts.json', JSON.stringify(out)); console.log(out.length, 'shots');
