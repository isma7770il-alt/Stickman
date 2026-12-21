// Scene timing from timeline.json and the voice's word timings (05-voiceover/words.json).
//   wt(scene, word, n)  local time (seconds into the scene) when the n-th such word starts
//   we(scene, word, n)  ... when it ends
// Words are matched without punctuation, so wt(3, 'وينكسر') finds «وينكسر».
const fs = require('fs');
const path = require('path');
const TL = JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'), 'utf8'));
const WORDS = JSON.parse(fs.readFileSync(path.join(__dirname, '../05-voiceover/words.json'), 'utf8'));
const D = TL.durations;
const START = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0));
const TOTAL = D.reduce((a, b) => a + b, 0);
const clean = (w) => w.replace(/[…؟?!.,،:«»"]/g, '');
function find(scene, word, n = 1) {
  const list = WORDS[scene] || [];
  let k = 0;
  for (const w of list) if (clean(w[0]) === word && ++k === n) return w;
  throw new Error(`scene ${scene}: no word «${word}» (#${n})`);
}
const lead = (scene) => TL.speech[scene - 1][0];
const wt = (scene, word, n = 1) => lead(scene) + find(scene, word, n)[1];
const we = (scene, word, n = 1) => lead(scene) + find(scene, word, n)[2];
// When the last word of a scene ends.
const speechEnd = (scene) => TL.speech[scene - 1][1];
module.exports = { TL, WORDS, D, START, TOTAL, wt, we, speechEnd };
