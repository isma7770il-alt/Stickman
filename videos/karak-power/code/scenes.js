// All 30 scenes in one table: scenes-a.js (1-10), scenes-b.js (11-20), scenes-c.js (21-30).
const fs = require('fs');
const path = require('path');
const SCENES = {};
for (const f of ['scenes-a', 'scenes-b', 'scenes-c']) {
  if (fs.existsSync(path.join(__dirname, f + '.js'))) Object.assign(SCENES, require('./' + f).SCENES);
}
// Placeholder for scenes not drawn yet.
const { B } = require('./kit');
for (let i = 1; i <= 30; i++) if (!SCENES[i]) SCENES[i] = () => B.sky('morning');
module.exports = { SCENES };
