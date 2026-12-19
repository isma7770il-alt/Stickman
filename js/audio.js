/* محرك الصوت: مؤثرات كرتونية ناعمة وصافية + تشغيل ملف الصوت الحقيقي المرفوع.
   لا يوجد أي توليد آلي للكلام ولا موسيقى خلفية: بدون ملف صوتي يعمل الاستوديو صامتاً
   والفم يتحرك حسب توقيت النص العربي. */
(() => {
  const KS = (window.KS = window.KS || {});
  const { clamp } = KS.util;

  // قواعد الصوت الناعم: موجات جيبية/مثلثية فقط، بداية ناعمة (≥ 8ms) بدون طقطقة،
  // ضجيج وردي مُرشَّح بدل الأبيض، ومرشّح عام يقصّ الترددات الحادة.
  const SOFT_ATTACK = 0.008;

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.live = new Set();
      this.playing = false;
      this.vol = { sfx: 0.8, voice: 1 };
      this.voiceMode = 'none'; // 'file' = ملف صوتي حقيقي، 'none' = صامت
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
      try {
        this.buildGraph(ctx);
      } catch (e) {
        this.ctx = null;
        return null;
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

    buildGraph(ctx) {
      // ضاغط لطيف يمنع التشويه عند تداخل الأصوات
      this.comp = ctx.createDynamicsCompressor();
      this.comp.threshold.value = -18;
      this.comp.knee.value = 24;
      this.comp.ratio.value = 3;
      this.comp.attack.value = 0.01;
      this.comp.release.value = 0.25;
      this.master = ctx.createGain();
      this.master.gain.value = 0.85;
      this.master.connect(this.comp);
      this.comp.connect(ctx.destination);
      // المؤثرات تمر عبر مرشّح يقصّ الحدّة العالية
      this.sfxBus = ctx.createGain();
      this.sfxSoft = ctx.createBiquadFilter();
      this.sfxSoft.type = 'lowpass';
      this.sfxSoft.frequency.value = 7000;
      this.sfxSoft.Q.value = 0.5;
      this.sfxBus.connect(this.sfxSoft);
      this.sfxSoft.connect(this.master);
      // الصوت الحقيقي المرفوع يمر كما هو
      this.voiceBus = ctx.createGain();
      this.voiceBus.connect(this.master);
      this.applyVolumes();
      // ضجيج وردي ناعم (أنعم بكثير من الضجيج الأبيض)
      const len = Math.floor(ctx.sampleRate * 2);
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      let seed = 12345, b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        const w = (seed / 0x7fffffff) * 2 - 1;
        b0 = 0.99765 * b0 + w * 0.099046;
        b1 = 0.963 * b1 + w * 0.2965164;
        b2 = 0.57 * b2 + w * 1.0526913;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
      }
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

    track(node) {
      this.live.add(node);
      node.onended = () => this.live.delete(node);
      return node;
    }

    // ===== نغمة ناعمة: جيبية أو مثلثية فقط، مع غلاف صوتي ناعم =====
    tone(when, freq, dur, o) {
      o = o || {};
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      osc.type = o.type === 'triangle' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, when);
      if (o.to) {
        if (o.exp) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), when + (o.glide || dur));
        else osc.frequency.linearRampToValueAtTime(o.to, when + (o.glide || dur));
      }
      const g = ctx.createGain();
      const peak = o.gain === undefined ? 0.25 : o.gain;
      const a = Math.max(SOFT_ATTACK, o.attack || 0);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(peak, when + a);
      if (o.decay) g.gain.exponentialRampToValueAtTime(0.0005, when + dur);
      else {
        const r = o.release === undefined ? Math.min(0.2, dur * 0.6) : Math.max(0.02, o.release);
        g.gain.setValueAtTime(peak, Math.max(when + a, when + dur - r));
        g.gain.linearRampToValueAtTime(0.0001, when + dur);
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
      let node = osc;
      if (o.lp) {
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = o.lp;
        f.Q.value = 0.7;
        osc.connect(f);
        node = f;
      }
      node.connect(g);
      g.connect(this.sfxBus);
      osc.start(when);
      osc.stop(when + dur + 0.05);
      this.track(osc);
    }

    // ===== نفَس هوائي ناعم (ضجيج وردي عبر مرشح تمرير منخفض) =====
    air(when, dur, o) {
      o = o || {};
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = o.band ? 'bandpass' : 'lowpass';
      f.frequency.setValueAtTime(o.freq || 1200, when);
      if (o.fPath) o.fPath.forEach(([tt, v]) => f.frequency.linearRampToValueAtTime(v, when + tt));
      f.Q.value = o.q || 0.7;
      const g = ctx.createGain();
      const peak = o.gain === undefined ? 0.2 : o.gain;
      const a = Math.max(SOFT_ATTACK, o.attack || 0);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(peak, when + a);
      if (o.hold) g.gain.setValueAtTime(peak, when + a + o.hold);
      g.gain.exponentialRampToValueAtTime(0.0005, when + dur);
      src.connect(f);
      f.connect(g);
      g.connect(this.sfxBus);
      src.start(when, (Math.abs(Math.sin(when * 91.7)) * 1.5) % 1.5);
      src.stop(when + dur + 0.05);
      this.track(src);
    }

    // ===== المؤثرات الكرتونية الناعمة =====
    sfx(id, when, gain) {
      if (!this.ctx) return;
      const g = gain || 1;
      const T = this;
      switch (id) {
        case 'pop': // فقاعة
          T.tone(when, 760, 0.12, { to: 260, exp: true, gain: 0.32 * g, decay: true });
          break;
        case 'whoosh': // مرور هواء
          T.air(when, 0.5, { band: true, freq: 300, fPath: [[0.22, 1500], [0.5, 380]], q: 0.9, gain: 0.32 * g, attack: 0.16 });
          break;
        case 'boing': // نابض
          T.tone(when, 150, 0.6, { type: 'triangle', to: 380, glide: 0.07, gain: 0.28 * g, vib: [14, 70, true], decay: true, lp: 1800 });
          break;
        case 'applause': { // تصفيق خفيف
          for (let i = 0; i < 60; i++) {
            const u = (i * 0.618) % 1;
            const tt = when + Math.pow(u, 0.85) * 2.1;
            const env = clamp(1 - Math.abs((tt - when) / 2.1 - 0.35), 0.25, 1);
            T.air(tt, 0.05, { band: true, freq: 1200 + ((i * 397) % 900), q: 1, gain: 0.13 * g * env });
          }
          T.air(when, 2.2, { freq: 1500, gain: 0.045 * g, attack: 0.3, hold: 0.9 });
          break;
        }
        case 'ding': // جرس
          T.tone(when, 1318, 1.2, { gain: 0.22 * g, decay: true });
          T.tone(when, 2636, 0.6, { gain: 0.05 * g, decay: true });
          T.tone(when + 0.13, 1760, 1.4, { gain: 0.2 * g, decay: true });
          break;
        case 'impact': // ارتطام مكتوم
          T.tone(when, 120, 0.4, { to: 45, exp: true, gain: 0.55 * g, decay: true });
          T.air(when, 0.22, { freq: 700, gain: 0.22 * g });
          break;
        case 'crickets': // صراصير هادئة
          for (let c = 0; c < 2; c++) {
            for (let k = 0; k < 4; k++) {
              for (let p = 0; p < 3; p++) {
                const tt = when + c * 0.23 + k * 0.5 + p * 0.045;
                T.tone(tt, 3600 + c * 300, 0.035, { gain: 0.045 * g, release: 0.02 });
              }
            }
          }
          break;
        case 'slideUp': // صفارة صاعدة
          T.tone(when, 400, 0.6, { to: 1300, glide: 0.55, gain: 0.2 * g, vib: [6, 12], release: 0.12 });
          break;
        case 'slideDown': // صفارة نازلة
          T.tone(when, 1300, 0.6, { to: 320, glide: 0.55, gain: 0.2 * g, vib: [6, 12], release: 0.12 });
          break;
        case 'drumroll': { // طبول ناعمة ثم ضربة
          const D = 1.5;
          for (let i = 0; i < 26; i++) {
            const tt = when + (i / 26) * D;
            T.tone(tt, i % 2 ? 190 : 170, 0.09, { to: 120, exp: true, gain: (0.08 + (0.16 * i) / 26) * g, decay: true });
          }
          T.tone(when + D, 110, 0.5, { to: 50, exp: true, gain: 0.45 * g, decay: true });
          T.tone(when + D, 1046, 0.9, { gain: 0.08 * g, decay: true });
          break;
        }
        case 'rimshot': // با-دُم-تس
          T.tone(when, 200, 0.18, { to: 130, exp: true, gain: 0.35 * g, decay: true });
          T.tone(when + 0.17, 150, 0.22, { to: 90, exp: true, gain: 0.38 * g, decay: true });
          T.air(when + 0.42, 0.45, { freq: 5000, gain: 0.07 * g });
          break;
        case 'fail': { // ترومبون حزين ناعم
          const notes = [62, 61, 60, 59];
          notes.forEach((m, i) => {
            const last = i === 3;
            const f = 440 * Math.pow(2, (m - 12 - 69) / 12);
            T.tone(when + i * 0.36, f, last ? 1.0 : 0.32, { type: 'triangle', gain: 0.26 * g, attack: 0.03, release: 0.12, lp: 900, vib: last ? [5, 6] : null });
          });
          break;
        }
        case 'sparkle': // لمعة
          for (let i = 0; i < 7; i++) T.tone(when + i * 0.06, 1500 + i * 260, 0.3, { gain: 0.06 * g, decay: true });
          break;
        case 'laugh': // ضحكة كرتونية بنغمات (بدون توليد كلام)
          for (let k = 0; k < 5; k++) {
            T.tone(when + k * 0.16, 620 - k * 45, 0.11, { type: 'triangle', to: 520 - k * 45, gain: 0.16 * g, release: 0.05, lp: 1600 });
          }
          break;
        case 'scratch': // ترجيع سريع ناعم
          T.tone(when, 900, 0.14, { to: 300, gain: 0.18 * g, release: 0.04 });
          T.tone(when + 0.14, 300, 0.14, { to: 800, gain: 0.16 * g, release: 0.05 });
          break;
        case 'honk': // زمّور
          T.tone(when, 440, 0.25, { type: 'triangle', to: 470, gain: 0.22 * g, release: 0.06, lp: 1400 });
          T.tone(when, 554, 0.25, { type: 'triangle', to: 590, gain: 0.14 * g, release: 0.06, lp: 1400 });
          break;
        case 'slap': // صفعة مكتومة
          T.air(when, 0.08, { band: true, freq: 1500, q: 0.8, gain: 0.3 * g });
          T.tone(when, 170, 0.1, { to: 80, exp: true, gain: 0.22 * g, decay: true });
          break;
        case 'clap': // تصفيقة واحدة
          T.air(when, 0.06, { band: true, freq: 1400, q: 1, gain: 0.26 * g });
          break;
      }
    }

    // ===== التشغيل المتزامن مع الخط الزمني =====
    play(P, fromT) {
      if (!this.ensure()) return;
      this.stop();
      this.P = P;
      const ctx = this.ctx;
      this.startCtx = ctx.currentTime + 0.08;
      this.startT = fromT;
      this.schedUntil = fromT;
      this.playing = true;
      // الصوت الحقيقي المرفوع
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

    // جدولة المؤثرات القادمة (نافذة 0.3 ثانية للأمام)
    pump() {
      if (!this.playing || !this.P) return;
      const P = this.P;
      const tNow = Math.max(this.startT, this.now());
      const a = this.schedUntil, b = tNow + 0.3;
      if (b <= a) return;
      const at = (t) => this.startCtx + (t - this.startT);
      // نعلّم المقطع كمُجدوَل أولاً: لو فشل صوت واحد لا يتكرر الخطأ ولا يتوقف الباقي
      this.schedUntil = b;
      for (const e of P.sfx) {
        if (e.t < a || e.t >= b) continue;
        try {
          this.sfx(e.id, at(e.t), e.gain);
        } catch (err) {
          this.failures = (this.failures || 0) + 1;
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

    // معاينة فورية لأزرار المؤثرات
    preview(id) {
      if (!this.ensure()) return;
      try {
        this.sfx(id, this.ctx.currentTime + 0.03, 1);
      } catch (e) { /* بدون صوت */ }
    }
  }

  KS.AudioEngine = AudioEngine;
})();
