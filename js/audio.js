/* محرك الصوت: مؤثرات كرتونية + صوت كرتوني متزامن مع الفم — كلها مُولّدة بـ Web Audio (بدون موسيقى خلفية) */
(() => {
  const KS = (window.KS = window.KS || {});
  const { hash, clamp } = KS.util;

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // جداول أشكال الفم ← ترددات (Formants) للصوت الكرتوني
  const FORMANTS = {
    open: [820, 1250], wide: [360, 2250], o: [460, 860], mid: [560, 1650], closed: [260, 1000], rest: [500, 1500],
  };

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.live = new Set();
      this.playing = false;
      this.vol = { sfx: 0.9, voice: 0.85 };
      this.voiceMode = 'babble';
      this.voiceBuffer = null;
    }

    // يجب استدعاؤها من داخل ضغطة زر (متطلبات iPad/Safari)
    ensure() {
      if (this.ctx) {
        this.wake();
        return this.ctx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        // "playback" يجعل الصوت يعمل حتى لو كان زر الصامت مفعّلاً في الآيباد
        if (navigator.audioSession) navigator.audioSession.type = 'playback';
      } catch (e) { /* غير مدعوم */ }
      let ctx;
      try {
        ctx = new AC();
      } catch (e) {
        return null;
      }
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
      // إذا قاطع النظام الصوت (مكالمة، تطبيق آخر) نحاول استئنافه عند العودة
      try {
        ctx.onstatechange = () => {
          if (this.playing && ctx.state !== 'running' && ctx.state !== 'closed') this.resumeQuietly();
        };
      } catch (e) { /* غير مدعوم */ }
      this.wake();
      return ctx;
    }

    resumeQuietly() {
      const ctx = this.ctx;
      if (!ctx || ctx.state === 'running' || ctx.state === 'closed') return;
      try {
        const p = ctx.resume();
        if (p && p.catch) p.catch(() => {});
      } catch (e) { /* تجاهل */ }
    }

    // يوقظ الصوت في Safari: استئناف + عيّنة صامتة قصيرة من داخل ضغطة المستخدم.
    // بدون ذلك قد يبقى currentTime ثابتاً عند الصفر على iPad.
    wake() {
      const ctx = this.ctx;
      if (!ctx) return;
      this.resumeQuietly();
      if (this.unlocked && ctx.state === 'running') return;
      try {
        if (!this.silentBuf) this.silentBuf = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
        const src = ctx.createBufferSource();
        src.buffer = this.silentBuf;
        src.connect(ctx.destination);
        src.start(0);
        this.unlocked = true;
      } catch (e) { /* تجاهل */ }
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
      if (this.voiceMode === 'file' && this.voiceBuffer && fromT < this.voiceBuffer.duration) {
        try {
          const src = ctx.createBufferSource();
          src.buffer = this.voiceBuffer;
          src.connect(this.voiceBus);
          src.start(this.startCtx, Math.max(0, fromT));
          this.track(src);
        } catch (e) { /* بدون صوت */ }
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
      // نعلّم المقطع كمُجدوَل أولاً: لو فشل صوت واحد لا يتكرر الخطأ ولا يتوقف الباقي
      this.schedUntil = b;
      const safe = (fn) => {
        try {
          fn();
        } catch (e) {
          this.failures = (this.failures || 0) + 1;
        }
      };
      // المؤثرات
      for (const e of P.sfx) if (e.t >= a && e.t < b) safe(() => this.sfx(e.id, at(e.t), e.gain));
      // الصوت الكرتوني
      for (const l of P.lines) {
        if (l.end < a || l.start >= b) continue;
        if (this.voiceMode !== 'babble' || !l.who) continue;
        const def = this.chars[l.who];
        const f0 = def ? def.pitch || 200 : 200;
        for (const s of l.syl) {
          if (s.t >= a && s.t < b) safe(() => this.syllable(at(s.t), s.dur, s.v, f0 * (1 + (hash(s.t * 13) - 0.5) * 0.12) * (s.emph ? 1.12 : 1), s.q, s.ex, s.emph ? 0.6 : 0.48));
        }
      }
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
      try {
        this.sfx(id, this.ctx.currentTime + 0.02, 1);
      } catch (e) { /* بدون صوت */ }
    }
    previewVoice(def, text) {
      if (!this.ensure()) return;
      try {
        this.previewVoiceRaw(def, text);
      } catch (e) { /* بدون صوت */ }
    }
    previewVoiceRaw(def, text) {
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
})();
