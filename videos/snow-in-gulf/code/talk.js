// How open Stiko's mouth is at each moment of the video, read from the loudness of his
// voice clips (the WAV files listed in timeline.json). Cartoon style: three mouth shapes,
// closed (0), half open (0.5) and wide (1), changing with the syllables.
const fs = require('fs');
const path = require('path');

function readWav(file) {
  const b = fs.readFileSync(file);
  let p = 12, rate = 44100, channels = 1;
  while (p + 8 <= b.length) {
    const id = b.toString('ascii', p, p + 4), n = b.readUInt32LE(p + 4);
    if (id === 'fmt ') { channels = b.readUInt16LE(p + 10); rate = b.readUInt32LE(p + 12); }
    if (id === 'data') {
      const raw = new Int16Array(b.buffer.slice(b.byteOffset + p + 8, b.byteOffset + p + 8 + n));
      const mono = new Float32Array(Math.floor(raw.length / channels));
      for (let i = 0; i < mono.length; i++) mono[i] = raw[i * channels] / 32768;
      return { samples: mono, rate };
    }
    p += 8 + n + (n % 2);
  }
  throw new Error('no audio data in ' + file);
}

// One mouth value per video frame for a clip.
function mouthFrames({ samples, rate }, fps) {
  const hop = rate / fps, n = Math.ceil(samples.length / hop), rms = new Float32Array(n);
  for (let f = 0; f < n; f++) {
    const a = Math.max(0, Math.round(f * hop)), z = Math.min(samples.length, Math.round((f + 1) * hop));
    let sum = 0;
    for (let i = a; i < z; i++) sum += samples[i] * samples[i];
    rms[f] = Math.sqrt(sum / Math.max(1, z - a));
  }
  const loud = [...rms].filter((v) => v > 0.01).sort((x, y) => x - y);
  const ref = loud.length ? loud[Math.floor(loud.length * 0.9)] : 1;
  // Compare each frame with the loudest one nearby, so the mouth opens on each syllable
  // and closes a little between them instead of staying open through a whole phrase.
  const raw = [...rms].map((v, f) => {
    if (v / ref < 0.15) return 0;
    let lo = Infinity, hi = 0;
    for (let k = Math.max(0, f - 4); k <= Math.min(n - 1, f + 4); k++) { lo = Math.min(lo, rms[k]); hi = Math.max(hi, rms[k]); }
    const r = (v - lo) / (hi - lo + 1e-6);
    return r > 0.6 ? 1 : r > 0.25 ? 0.5 : 0;
  });
  // Hold each shape for at least two frames so the mouth does not flicker.
  const out = raw.slice();
  for (let f = 1; f < out.length; f++) if (out[f] !== out[f - 1] && f >= 2 && out[f - 1] !== out[f - 2]) out[f] = out[f - 1];
  return out;
}

function makeTalk(timeline, baseDir, fps = 30) {
  const clips = (timeline.voice || []).filter((c) => fs.existsSync(path.join(baseDir, c.file)))
    .map((c) => ({ at: c.at, frames: mouthFrames(readWav(path.join(baseDir, c.file)), fps) }));
  return (T) => {
    for (const c of clips) {
      const f = Math.floor((T - c.at) * fps);
      if (f >= 0 && f < c.frames.length) return c.frames[f];
    }
    return 0;
  };
}

module.exports = { makeTalk };
