/* محرك الصوت: مؤثرات كرتونية + موسيقى خلفية + صوت كرتوني متزامن مع الفم — كلها مُولّدة بـ Web Audio */
(() => {
  const KS = (window.KS = window.KS || {});
  const { hash, clamp } = KS.util;

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // جداول أشكال الفم ← ترددات (Formants) للصوت الكرتوني
  const FORMANTS = {
    open: [820, 1250], wide: [360, 2250], o: [460, 860], mid: [560, 1650], closed: [260, 1000], rest: [500, 1500],
  };

  const MOODS = {
    happy: { bpm: 116, chords: [[36, [60, 64, 67]], [43, [59, 62, 67]], [45, [57, 60, 64]], [41, [57, 60, 65]]], scale: [72, 74, 76, 79, 81, 84] },
    suspense: { bpm: 92, chords: [[45, [57, 60, 64]], [45, [57, 60, 64]], [41, [57, 60, 65]], [40, [56, 59, 64]]], scale: [69, 71, 72, 76] },
    calm: { bpm: 78, chords: [[41, [65, 69, 72]], [36, [64, 67, 72]], [38, [62, 65, 69]], [34, [62, 65, 70]]], scale: [77, 79, 81, 84] },
    silly: { bpm: 128, chords: [[41, [65, 69, 72]], [36, [64, 67, 70]], [41, [65, 69, 72]], [36, [64, 67, 70]]], scale: [65, 67, 69, 70, 72, 74, 76, 77] },
    epic: { bpm: 140, chords: [[38, [62, 65, 69]], [34, [58, 62, 65]], [41, [60, 65, 69]], [36, [60, 64, 67]]], scale: [74, 76, 77, 79, 81] },
  };

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.live = new Set();
      this.playing = false;
      this.vol = { music: 0.55, sfx: 0.9, voice: 0.85 };
      this.voiceMode = 'babble';
      this.voiceBuffer = null;
    }

    // يجب استدعاؤها من داخل ضغطة زر (متطلبات iPad/Safari)
    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return this.ctx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        if (navigator.audioSession) navigator.audioSession.type = 'playback';
      } catch (e) { /* غير مدعوم */ }
      const ctx = new AC();
      this.ctx = ctx;
      this.comp = ctx.createDynamicsCompressor();
      this.comp.threshold.value = -14;
      this.comp.knee.value = 12;
      this.comp.ratio.value = 4;
      this.comp.attack.value = 0.004;
      this.comp.release.value = 0.2;
      this.master = ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.comp);
      this.comp.connect(ctx.destination);
      this.musicBus = ctx.createGain();
      this.duck = ctx.createGain();
      this.musicBus.connect(this.duck);
      this.duck.connect(this.master);
      this.sfxBus = ctx.createGain();
      this.sfxBus.connect(this.master);
      this.voiceBus = ctx.createGain();
      this.voiceBus.connect(this.master);
      this.applyVolumes();
      // ضجيج أبيض جاهز
      const len = ctx.sampleRate * 2;
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      let seed = 12345;
      for (let i = 0; i < len; i++) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        d[i] = (seed / 0x7fffffff) * 2 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    recordStream() {
      if (!this.ctx) return null;
      if (!this.recDest) {
        try {
          this.recDest = this.ctx.createMediaStreamDestination();
          this.comp.connect(this.recDest);
        } catch (e) {
          return null;
        }
      }
      return this.recDest.stream;
    }

    applyVolumes() {
      if (!this.ctx) return;
      this.musicBus.gain.value = this.vol.music * 0.5;
      this.sfxBus.gain.value = this.vol.sfx;
      this.voiceBus.gain.value = this.vol.voice;
    }

    track(node, stopAt) {
      this.live.add(node);
      node.onended = () => this.live.delete(node);
      return node;
    }

    // ===== أدوات تركيب الصوت =====
    tone(when, freq, dur, o) {
      o = o || {};
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(freq, when);
      if (o.to) {
        if (o.exp) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), when + (o.glide || dur));
        else osc.frequency.linearRampToValueAtTime(o.to, when + (o.glide || dur));
      }
      if (o.detune) osc.detune.value = o.detune;
      const g = ctx.createGain();
      const peak = o.gain === undefined ? 0.3 : o.gain;
      const a = o.attack || 0.005, r = o.release === undefined ? Math.min(0.2, dur * 0.6) : o.release;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(peak, when + a);
      if (o.decay) g.gain.exponentialRampToValueAtTime(0.0008, when + dur);
      else {
        g.gain.setValueAtTime(peak, Math.max(when + a, when + dur - r));
        g.gain.linearRampToValueAtTime(0.0001, when + dur);
      }
      let node = osc;
      if (o.lp || o.bp || o.hp) {
        const f = ctx.createBiquadFilter();
        f.type = o.lp ? 'lowpass' : o.bp ? 'bandpass' : 'highpass';
        f.frequency.setValueAtTime(o.lp || o.bp || o.hp, when);
        if (o.fTo) f.frequency.linearRampToValueAtTime(o.fTo, when + dur);
        f.Q.value = o.q || 1;
        osc.connect(f);
        node = f;
      }
      if (o.vib) {
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        lfo.frequency.value = o.vib[0];
        lg.gain.setValueAtTime(o.vib[1], when);
        if (o.vib[2]) lg.gain.linearRampToValueAtTime(0, when + dur);
        lfo.connect(lg);
        lg.connect(osc.frequency);
        lfo.start(when);
        lfo.stop(when + dur + 0.05);
        this.track(lfo);
      }
      node.connect(g);
      g.connect(o.dest || this.sfxBus);
      osc.start(when);
      osc.stop(when + dur + 0.05);
      this.track(osc);
      return osc;
    }

    noise(when, dur, o) {
      o = o || {};
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = o.type || 'bandpass';
      f.frequency.setValueAtTime(o.freq || 1000, when);
      if (o.fTo) f.frequency.exponentialRampToValueAtTime(o.fTo, when + (o.fT || dur));
      if (o.fPath) o.fPath.forEach(([tt, v]) => f.frequency.linearRampToValueAtTime(v, when + tt));
      f.Q.value = o.q || 1;
      const g = ctx.createGain();
      const peak = o.gain === undefined ? 0.3 : o.gain;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(peak, when + (o.attack || 0.003));
      if (o.swell) g.gain.linearRampToValueAtTime(peak, when + dur * 0.5);
      g.gain.exponentialRampToValueAtTime(0.0008, when + dur);
      src.connect(f);
      f.connect(g);
      g.connect(o.dest || this.sfxBus);
      src.start(when, Math.random() * 1.5);
      src.stop(when + dur + 0.05);
      this.track(src);
    }

    // ===== المؤثرات الكرتونية =====
    sfx(id, when, gain) {
      if (!this.ctx) return;
      const g = gain || 1;
      const T = this;
      switch (id) {
        case 'pop':
          T.tone(when, 900, 0.1, { to: 220, exp: true, gain: 0.5 * g, decay: true });
          T.noise(when, 0.03, { freq: 3000, gain: 0.25 * g });
          break;
        case 'whoosh':
          T.noise(when, 0.55, { freq: 300, fPath: [[0.22, 2600], [0.55, 500]], q: 1.4, gain: 0.55 * g, attack: 0.18 });
          break;
        case 'boing':
          T.tone(when, 140, 0.75, { type: 'triangle', to: 420, glide: 0.07, gain: 0.5 * g, vib: [16, 110, true], decay: true });
          T.tone(when, 280, 0.5, { to: 600, glide: 0.06, gain: 0.15 * g, vib: [16, 160, true], decay: true });
          break;
        case 'applause': {
          for (let i = 0; i < 110; i++) {
            const tt = when + Math.pow(Math.random(), 0.8) * 2.3;
            const env = 1 - Math.abs((tt - when) / 2.3 - 0.35);
            T.noise(tt, 0.04, { freq: 1100 + Math.random() * 1500, q: 1.1, gain: 0.22 * g * clamp(env, 0.2, 1) });
          }
          T.noise(when, 2.4, { freq: 1500, q: 0.6, gain: 0.08 * g, attack: 0.3, swell: true });
          break;
        }
        case 'ding':
          [[1568, 0.4], [3136, 0.12], [4704, 0.05]].forEach(([f, a]) => T.tone(when, f, 1.4, { gain: a * g, decay: true }));
          [[2093, 0.35], [4186, 0.1]].forEach(([f, a]) => T.tone(when + 0.13, f, 1.6, { gain: a * g, decay: true }));
          break;
        case 'impact':
          T.tone(when, 130, 0.45, { to: 38, exp: true, gain: 0.9 * g, decay: true });
          T.noise(when, 0.25, { type: 'lowpass', freq: 1400, gain: 0.6 * g });
          T.noise(when + 0.01, 0.12, { freq: 3000, q: 0.7, gain: 0.25 * g });
          break;
        case 'crickets':
          for (let c = 0; c < 2; c++) {
            for (let k = 0; k < 4; k++) {
              for (let p = 0; p < 3; p++) {
                const tt = when + c * 0.23 + k * 0.5 + p * 0.045;
                T.tone(tt, 4300 + c * 350, 0.03, { gain: 0.08 * g, attack: 0.004, release: 0.015 });
              }
            }
          }
          break;
        case 'slideUp':
          T.tone(when, 380, 0.7, { to: 1700, glide: 0.65, gain: 0.3 * g, vib: [7, 18], release: 0.1 });
          break;
        case 'slideDown':
          T.tone(when, 1700, 0.7, { to: 280, glide: 0.65, gain: 0.3 * g, vib: [7, 18], release: 0.1 });
          break;
        case 'drumroll': {
          const D = 1.5;
          for (let i = 0; i < 34; i++) {
            const tt = when + (i / 34) * D;
            T.noise(tt, 0.05, { type: 'highpass', freq: 1500, gain: (0.08 + (0.22 * i) / 34) * g });
          }
          T.tone(when + D, 110, 0.4, { to: 45, exp: true, gain: 0.7 * g, decay: true });
          T.noise(when + D, 1.1, { type: 'highpass', freq: 5000, gain: 0.32 * g });
          break;
        }
        case 'rimshot':
          T.tone(when, 220, 0.18, { to: 130, exp: true, gain: 0.55 * g, decay: true });
          T.noise(when, 0.08, { freq: 1800, gain: 0.2 * g });
          T.tone(when + 0.17, 150, 0.2, { to: 85, exp: true, gain: 0.6 * g, decay: true });
          T.noise(when + 0.42, 0.7, { type: 'highpass', freq: 6000, gain: 0.35 * g });
          T.tone(when + 0.42, 110, 0.2, { to: 50, exp: true, gain: 0.5 * g, decay: true });
          break;
        case 'fail': {
          const notes = [62, 61, 60, 59];
          notes.forEach((m, i) => {
            const last = i === 3;
            const tt = when + i * 0.36;
            const d = last ? 1.1 : 0.32;
            T.tone(tt, mtof(m - 12), d, { type: 'sawtooth', lp: 500, fTo: last ? 900 : 1300, q: 3, gain: 0.32 * g, attack: 0.04, release: 0.12, vib: last ? [6, 9] : null });
          });
          break;
        }
        case 'sparkle':
          for (let i = 0; i < 8; i++) T.tone(when + i * 0.06, 1800 + i * 380 + Math.random() * 200, 0.35, { gain: 0.1 * g, decay: true });
          break;
        case 'laugh':
          for (let v = 0; v < 4; v++) {
            const base = 170 + v * 55 + Math.random() * 30;
            for (let k = 0; k < 6; k++) {
              const tt = when + v * 0.07 + k * 0.19 + Math.random() * 0.03;
              this.syllable(tt, 0.12, 'open', base * (1 - k * 0.03), false, false, 0.12 * g, this.sfxBus);
            }
          }
          break;
        case 'scratch':
          T.noise(when, 0.32, { freq: 900, fPath: [[0.08, 3200], [0.16, 700], [0.26, 2600], [0.32, 600]], q: 3, gain: 0.5 * g });
          break;
        case 'honk':
          T.tone(when, 420, 0.28, { type: 'square', to: 470, bp: 1100, q: 2, gain: 0.45 * g, release: 0.05 });
          T.tone(when, 530, 0.28, { type: 'square', to: 590, bp: 1400, q: 2, gain: 0.3 * g, release: 0.05 });
          break;
        case 'slap':
          T.noise(when, 0.09, { freq: 2400, q: 0.9, gain: 0.6 * g });
          T.tone(when, 180, 0.1, { to: 80, exp: true, gain: 0.3 * g, decay: true });
          break;
        case 'clap':
          T.noise(when, 0.06, { freq: 1700, q: 1.2, gain: 0.45 * g });
          break;
      }
    }

    // ===== الصوت الكرتوني (مقطع واحد) =====
    syllable(when, dur, vowel, f0, question, exclaim, gain, dest) {
      const ctx = this.ctx;
      const F = FORMANTS[vowel] || FORMANTS.mid;
      dur = Math.max(0.05, dur);
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      const fStart = f0 * (exclaim ? 1.1 : 1.03);
      osc.frequency.setValueAtTime(fStart, when);
      osc.frequency.linearRampToValueAtTime(f0 * (question ? 1.3 : 0.92), when + dur);
      const mix = ctx.createGain();
      mix.gain.value = 1;
      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.value = F[0];
      f1.Q.value = 7;
      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.value = F[1];
      f2.Q.value = 9;
      const g2 = ctx.createGain();
      g2.gain.value = 0.55;
      const out = ctx.createGain();
      const peak = (gain || 0.5) * (vowel === 'closed' ? 0.5 : 1);
      out.gain.setValueAtTime(0.0001, when);
      out.gain.linearRampToValueAtTime(peak, when + 0.018);
      out.gain.setValueAtTime(peak, when + dur * 0.7);
      out.gain.linearRampToValueAtTime(0.0001, when + dur);
      osc.connect(f1);
      osc.connect(f2);
      f1.connect(out);
      f2.connect(g2);
      g2.connect(out);
      out.connect(dest || this.voiceBus);
      osc.start(when);
      osc.stop(when + dur + 0.03);
      this.track(osc);
    }

    // ===== الموسيقى =====
    musicStep(mood, k, when, stepDur, segT0) {
      const M = MOODS[mood];
      if (!M) return;
      const s = k % 16, bar = Math.floor(k / 16);
      const [bass, triad] = M.chords[bar % 4];
      const dest = this.musicBus;
      const T = this;
      const kick = (g) => T.tone(when, 120, 0.3, { to: 42, exp: true, gain: g, decay: true, dest });
      const snare = (g) => T.noise(when, 0.14, { freq: 1900, q: 0.8, gain: g, dest });
      const hat = (g) => T.noise(when, 0.04, { type: 'highpass', freq: 7000, gain: g, dest });
      const pluck = (m, g, d, type) => T.tone(when, mtof(m), d || stepDur * 1.5, { type: type || 'triangle', gain: g, decay: true, dest });
      if (mood === 'happy') {
        if (s === 0 || s === 8) kick(0.55);
        if (s === 4 || s === 12) snare(0.22);
        if (s % 2 === 0) hat(s % 4 === 0 ? 0.06 : 0.04);
        if (s === 0 || s === 8) pluck(bass, 0.38, stepDur * 3, 'triangle');
        if (s === 6 || s === 14) pluck(bass + 12, 0.25, stepDur * 1.5, 'triangle');
        if (s % 4 === 2) triad.forEach((m) => pluck(m, 0.06, stepDur * 1.2, 'square'));
        const phrase = bar % 2;
        const rh = [1, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0];
        if (rh[s] && hash(phrase * 31 + s * 7 + 3) > 0.25) {
          const pick = s % 8 === 0 ? triad[Math.floor(hash(bar + s) * 3)] + 12 : M.scale[Math.floor(hash(phrase * 17 + s) * M.scale.length)];
          T.tone(when, mtof(pick), stepDur * 2.2, { gain: 0.16, decay: true, dest });
          T.tone(when, mtof(pick) * 4, stepDur, { gain: 0.03, decay: true, dest });
        }
      } else if (mood === 'suspense') {
        if (s === 0) T.tone(when, mtof(bass - 12), stepDur * 16, { type: 'sawtooth', lp: 260, gain: 0.2, attack: 0.3, release: 0.4, dest });
        if (s === 0 || s === 3) kick(s ? 0.3 : 0.45);
        hat(0.025 + (s % 4 === 0 ? 0.02 : 0));
        if (s % 2 === 0) pluck(triad[(s / 2) % 3] - 12, 0.16, stepDur * 1.3, 'triangle');
        if (bar % 2 === 1 && s >= 8 && s % 2 === 0) T.tone(when, mtof(triad[2] + 12), stepDur * 1.8, { type: 'sine', gain: 0.06, vib: [9, 6], dest });
      } else if (mood === 'calm') {
        if (s === 0) {
          triad.forEach((m) => {
            T.tone(when, mtof(m - 12), stepDur * 16, { type: 'triangle', gain: 0.05, attack: 0.7, release: 0.8, dest });
            T.tone(when, mtof(m - 12), stepDur * 16, { type: 'triangle', gain: 0.04, attack: 0.7, release: 0.8, detune: 9, dest });
          });
          T.tone(when, mtof(bass), stepDur * 16, { type: 'sine', gain: 0.2, attack: 0.3, release: 0.6, dest });
          kick(0.18);
        }
        if (s % 2 === 0) {
          const arp = [triad[0], triad[1], triad[2], triad[1] + 12][(s / 2) % 4] + 12;
          T.tone(when, mtof(arp), stepDur * 3, { gain: 0.07, decay: true, dest });
        }
      } else if (mood === 'silly') {
        if (s === 0) pluck(bass, 0.42, stepDur * 2.5, 'sawtooth');
        if (s === 8) pluck(bass + 7, 0.38, stepDur * 2.5, 'sawtooth');
        if (s === 4 || s === 12) triad.forEach((m) => T.tone(when, mtof(m - 12), stepDur * 1.2, { type: 'square', lp: 1500, gain: 0.05, decay: true, dest }));
        if (s % 4 === 2) T.tone(when, 1300, 0.05, { gain: 0.12, decay: true, dest });
        const rh = [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0];
        if (rh[s] && hash(bar * 13 + s) > 0.3) {
          const n = M.scale[Math.floor(hash((bar % 2) * 29 + s * 3) * M.scale.length)];
          T.tone(when, mtof(n - 12), stepDur * 0.9, { type: 'square', lp: 900, q: 2, gain: 0.09, release: 0.03, dest });
        }
        if (bar % 4 === 3 && s === 12) T.tone(when, 500, stepDur * 4, { to: 1400, gain: 0.08, vib: [7, 15], dest });
      } else if (mood === 'epic') {
        if (s === 0 || s === 6 || s === 8) kick(0.6);
        if (s === 4 || s === 12) snare(0.3);
        hat(0.03);
        if (s % 2 === 0) T.tone(when, mtof(bass - 12 + (s % 4 === 2 ? 12 : 0)), stepDur * 1.6, { type: 'sawtooth', lp: 700, gain: 0.14, release: 0.05, dest });
        if (s === 0 || s === 3 || s === 6 || s === 10) {
          [0, 7, 12].forEach((iv) => T.tone(when, mtof(triad[0] - 12 + iv), stepDur * 1.8, { type: 'sawtooth', lp: 1800, gain: 0.045, release: 0.08, dest }));
        }
        if (bar % 4 === 0 && s === 0) T.noise(when, 1.4, { type: 'highpass', freq: 5000, gain: 0.12, dest });
      }
    }

    // ===== التشغيل المتزامن مع الخط الزمني =====
    play(P, fromT, characters) {
      if (!this.ensure()) return;
      this.stop();
      this.P = P;
      this.chars = {};
      (characters || P.chars).forEach((c) => (this.chars[c.id] = c));
      const ctx = this.ctx;
      this.startCtx = ctx.currentTime + 0.08;
      this.startT = fromT;
      this.schedUntil = fromT;
      this.playing = true;
      this.duck.gain.cancelScheduledValues(0);
      this.duck.gain.setValueAtTime(1, ctx.currentTime);
      if (this.voiceMode === 'file' && this.voiceBuffer && fromT < this.voiceBuffer.duration) {
        const src = ctx.createBufferSource();
        src.buffer = this.voiceBuffer;
        src.connect(this.voiceBus);
        src.start(this.startCtx, Math.max(0, fromT));
        this.track(src);
      }
      this.pump();
      this.timer = setInterval(() => this.pump(), 40);
    }

    now() {
      if (!this.ctx || !this.playing) return null;
      return this.ctx.currentTime - this.startCtx + this.startT;
    }

    pump() {
      if (!this.playing || !this.P) return;
      const P = this.P;
      const tNow = Math.max(this.startT, this.now());
      const a = this.schedUntil, b = tNow + 0.3;
      if (b <= a) return;
      const at = (t) => this.startCtx + (t - this.startT);
      // المؤثرات
      for (const e of P.sfx) if (e.t >= a && e.t < b) this.sfx(e.id, at(e.t), e.gain);
      // الصوت الكرتوني + خفض الموسيقى أثناء الكلام
      for (const l of P.lines) {
        if (l.end < a || l.start >= b) continue;
        if (l.start >= a && l.start < b && !l.narrate) {
          this.duck.gain.setTargetAtTime(0.42, at(l.start), 0.06);
        }
        if (l.end >= a && l.end < b && !l.narrate) this.duck.gain.setTargetAtTime(1, at(l.end + 0.15), 0.25);
        if (this.voiceMode !== 'babble' || !l.who) continue;
        const def = this.chars[l.who];
        const f0 = def ? def.pitch || 200 : 200;
        for (const s of l.syl) {
          if (s.t >= a && s.t < b) this.syllable(at(s.t), s.dur, s.v, f0 * (1 + (hash(s.t * 13) - 0.5) * 0.12) * (s.emph ? 1.12 : 1), s.q, s.ex, s.emph ? 0.6 : 0.48);
        }
      }
      // الموسيقى
      const cues = P.musicCues;
      for (let i = 0; i < cues.length; i++) {
        const c = cues[i];
        const end = i + 1 < cues.length ? cues[i + 1].t : P.duration;
        if (c.mood === 'none' || !MOODS[c.mood] || end <= a || c.t >= b) continue;
        const stepDur = 60 / MOODS[c.mood].bpm / 4;
        let k = Math.max(0, Math.ceil((a - c.t) / stepDur - 1e-6));
        for (;; k++) {
          const tt = c.t + k * stepDur;
          if (tt >= b || tt >= end - 0.05) break;
          if (tt < a) continue;
          // خفوت الموسيقى في آخر ثانية من الفيديو
          if (tt > P.duration - 1.2) continue;
          this.musicStep(c.mood, k, at(tt), stepDur, c.t);
        }
      }
      this.schedUntil = b;
    }

    stop() {
      this.playing = false;
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      for (const n of this.live) {
        try {
          n.onended = null;
          n.stop(0);
        } catch (e) { /* انتهى مسبقاً */ }
      }
      this.live.clear();
    }

    // معاينة فورية (أزرار المؤثرات وتجربة الصوت)
    preview(id) {
      if (!this.ensure()) return;
      this.sfx(id, this.ctx.currentTime + 0.02, 1);
    }
    previewVoice(def, text) {
      if (!this.ensure()) return;
      const words = (text || 'أهلاً يا أصدقاء! أنا ' + def.name).split(/\s+/);
      let t = this.ctx.currentTime + 0.05;
      for (const w of words) {
        const d = KS.arabic.wordDuration(w, 1);
        const ss = KS.arabic.syllables(w);
        const W = ss.reduce((a, s) => a + s.weight, 0) || 1;
        let tt = t;
        for (const s of ss) {
          const sd = (d * s.weight) / W;
          this.syllable(tt, sd * 0.92, s.vowel, def.pitch || 200, /[؟?]$/.test(w), /!$/.test(w), 0.5);
          tt += sd;
        }
        t += d + KS.arabic.trailingPause(w) + 0.04;
      }
    }
  }

  KS.AudioEngine = AudioEngine;
  KS.MOODS = MOODS;
})();
