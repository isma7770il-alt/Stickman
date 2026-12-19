/* أدوات رياضية مشتركة: تنعيم، نوابض فيزيائية، ضجيج حتمي */
(() => {
  const KS = (window.KS = window.KS || {});

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const invLerp = (a, b, v) => (b === a ? 0 : clamp((v - a) / (b - a), 0, 1));
  const smooth = (t) => t * t * (3 - 2 * t);

  const ease = {
    linear: (t) => t,
    inQuad: (t) => t * t,
    outQuad: (t) => 1 - (1 - t) * (1 - t),
    inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inCubic: (t) => t * t * t,
    outBack: (t) => {
      const c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    outElastic: (t) => {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
    },
  };

  // نافذة زمنية ناعمة: ترتفع من 0 إلى 1 خلال fadeIn ثم تنخفض قبل النهاية
  function envelope(u, dur, fadeIn, fadeOut) {
    if (u < 0 || u > dur) return 0;
    const a = fadeIn > 0 ? smooth(clamp(u / fadeIn, 0, 1)) : 1;
    const b = fadeOut > 0 ? smooth(clamp((dur - u) / fadeOut, 0, 1)) : 1;
    return Math.min(a, b);
  }

  // ضجيج حتمي (نفس النتيجة دائماً لنفس المدخل) — مهم للتقديم والتصدير المتطابق
  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }
  function hash2(a, b) {
    return hash(a * 57.31 + b * 113.97);
  }
  function noise1(x) {
    const i = Math.floor(x), f = x - i;
    return lerp(hash(i), hash(i + 1), smooth(f)) * 2 - 1;
  }
  function strHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967295;
  }

  // نابض مخمّد: يعطي تجاوزاً بسيطاً للهدف (follow-through) ثم استقراراً
  class Spring {
    constructor(value = 0, stiffness = 170, damping = 0.55) {
      this.v = value;
      this.vel = 0;
      this.k = stiffness;
      this.zeta = damping;
    }
    step(target, dt) {
      const c = 2 * Math.sqrt(this.k) * this.zeta;
      // خطوات فرعية للاستقرار حتى لو كان الإطار بطيئاً
      const n = Math.max(1, Math.ceil(dt / (1 / 120)));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        const acc = -this.k * (this.v - target) - c * this.vel;
        this.vel += acc * h;
        this.v += this.vel * h;
      }
      return this.v;
    }
    reset(v) {
      this.v = v;
      this.vel = 0;
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function ellipse(ctx, x, y, rx, ry, rot = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2);
  }

  function star(ctx, x, y, r1, r2, n, rot = 0) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? r2 : r1;
      const a = rot + (i * Math.PI) / n - Math.PI / 2;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }

  // تفتيح/تغميق لون سداسي
  function shade(hex, amt) {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map((x) => x + x).join('');
    const n = parseInt(c, 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const f = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((f - r) * p + r);
    g = Math.round((f - g) * p + g);
    b = Math.round((f - b) * p + b);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  function fmtTime(t) {
    t = Math.max(0, t);
    const m = Math.floor(t / 60), s = Math.floor(t % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v ? JSON.parse(v) : fallback;
      } catch (e) {
        return fallback;
      }
    },
    set(key, val) {
      try {
        localStorage.setItem(key, JSON.stringify(val));
      } catch (e) { /* التخزين غير متاح: نتجاهل بهدوء */ }
    },
  };

  const deepCopy = (o) => JSON.parse(JSON.stringify(o));

  KS.util = {
    clamp, lerp, invLerp, smooth, ease, envelope, hash, hash2, noise1, strHash,
    Spring, roundRect, ellipse, star, shade, fmtTime, store, deepCopy,
  };
})();
