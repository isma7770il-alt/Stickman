/* الرسّام: يجمع الخلفية والشخصيات والمؤثرات والترجمة والانتقالات في إطار واحد */
(() => {
  const KS = (window.KS = window.KS || {});
  const { clamp, roundRect, star } = KS.util;
  const INK = '#1d1a2e';

  const FORMATS = {
    landscape: { W: 1920, H: 1080, refZoom: 1, refY: -290, name: 'يوتيوب 16:9' },
    portrait: { W: 1080, H: 1920, refZoom: 1.42, refY: -200, name: 'شورتس 9:16' },
  };

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.format = 'landscape';
      this.pixelScale = 1;
    }

    setFormat(f) {
      this.format = FORMATS[f] ? f : 'landscape';
    }

    // ضبط دقة الرسم الفعلية (أقل في المعاينة لسرعة الآيباد، كاملة عند التصدير)
    setResolution(scale) {
      const F = FORMATS[this.format];
      this.pixelScale = scale;
      const w = Math.round(F.W * scale), h = Math.round(F.H * scale);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
    }

    view() {
      const F = FORMATS[this.format];
      return { W: F.W, H: F.H, k: this.canvas.width / F.W, base: Math.min(F.W, F.H) / 1000, refZoom: F.refZoom, refY: F.refY };
    }

    render(frame, opts) {
      const ctx = this.ctx;
      const v = this.view();
      ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, v.W, v.H);
      if (!frame) return;
      const cam = frame.camera;
      const t = frame.t;
      // الخلفية
      KS.backgrounds.draw(ctx, frame.scene.bg, v, cam, t);
      // العالم
      ctx.save();
      ctx.translate(v.W / 2, v.H / 2);
      ctx.rotate(cam.rot);
      const S = v.base * cam.zoom;
      ctx.scale(S, S);
      ctx.translate(-cam.x, -cam.y);
      for (const ch of frame.chars) ch.draw(ctx, t);
      for (const fx of frame.effects) KS.effects.draw(ctx, fx, frame.chars, t, { comicWords: opts.comicWords !== false, groundY: 0 });
      ctx.restore();
      // تظليل خفيف للأطراف (لمسة سينمائية)
      if (frame.scene.bg !== 'green') {
        ctx.save();
        ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
        const g = ctx.createRadialGradient(v.W / 2, v.H / 2, Math.min(v.W, v.H) * 0.45, v.W / 2, v.H / 2, Math.max(v.W, v.H) * 0.75);
        g.addColorStop(0, 'rgba(20,10,40,0)');
        g.addColorStop(1, 'rgba(20,10,40,.28)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, v.W, v.H);
        ctx.restore();
      }
      // العنوان العلوي (للشورتس)
      if (opts.showTitle && opts.title) KS.captions.drawTitle(ctx, opts.title, v, t);
      // الترجمة
      let spColor = null;
      if (frame.captions && frame.captions.who && opts.captions.speakerColors) {
        const ch = frame.chars.find((c) => c.def.id === frame.captions.who);
        spColor = ch ? ch.def.capColor || null : null;
      }
      KS.captions.draw(ctx, frame.captions, v, opts.captions, t, spColor);
      // الانتقال بين المشاهد
      if (frame.transition) this.drawTransition(ctx, v, frame);
      // العلامة المائية
      if (opts.watermark) {
        ctx.save();
        ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
        ctx.globalAlpha = 0.75;
        ctx.font = '800 ' + (v.H > v.W ? 40 : 34) + 'px "Baloo Bhaijaan 2", sans-serif';
        ctx.textAlign = 'left';
        ctx.direction = 'rtl';
        ctx.lineWidth = 7;
        ctx.strokeStyle = INK;
        ctx.lineJoin = 'round';
        const wx = 36, wy = v.H - 40;
        ctx.strokeText(opts.watermark, wx, wy);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(opts.watermark, wx, wy);
        ctx.restore();
      }
    }

    drawTransition(ctx, v, frame) {
      const tr = frame.transition;
      const p = clamp(tr.p, 0, 1);
      // مقدار التغطية: 0 = لا شيء، 1 = الشاشة مغطاة بالكامل
      const cover = tr.phase === 'out' ? p : 1 - p;
      ctx.save();
      ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
      if (tr.type === 'iris') {
        // مركز الدائرة على وجه الشخصية الأولى
        let cx = v.W / 2, cy = v.H * 0.42;
        const ch = frame.chars.find((c) => c.state && !c.state.hidden);
        if (ch && ch.rig) {
          const a = ch.anchors().head;
          const cam = frame.camera;
          const S = v.base * cam.zoom;
          cx = clamp(v.W / 2 + (a.x - cam.x) * S, v.W * 0.2, v.W * 0.8);
          cy = clamp(v.H / 2 + (a.y - cam.y) * S, v.H * 0.2, v.H * 0.8);
        }
        const maxR = Math.hypot(Math.max(cx, v.W - cx), Math.max(cy, v.H - cy)) * 1.05;
        const r = maxR * (1 - cover);
        ctx.beginPath();
        ctx.rect(0, 0, v.W, v.H);
        ctx.arc(cx, cy, Math.max(0.01, r), 0, Math.PI * 2, true);
        ctx.fillStyle = '#0e0c18';
        ctx.fill();
        if (r > 2) {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.lineWidth = 10;
          ctx.strokeStyle = '#ff7b1c';
          ctx.stroke();
        }
      } else if (tr.type === 'wipe') {
        // لوح أصفر يمسح الشاشة من اليمين إلى اليسار
        const w = v.W * 1.3;
        const x0 = tr.phase === 'out' ? v.W + (-0.15 * v.W - v.W) * p : -0.15 * v.W - (w + 0.15 * v.W) * p;
        ctx.save();
        ctx.translate(x0, 0);
        ctx.beginPath();
        ctx.moveTo(0.15 * v.W, 0);
        ctx.lineTo(w + 0.15 * v.W, 0);
        ctx.lineTo(w, v.H);
        ctx.lineTo(0, v.H);
        ctx.closePath();
        ctx.fillStyle = '#ffd23f';
        ctx.fill();
        ctx.lineWidth = 14;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.clip();
        ctx.strokeStyle = 'rgba(255,123,28,.55)';
        ctx.lineWidth = 46;
        for (let i = -4; i < 30; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 130, -20);
          ctx.lineTo(i * 130 - 260, v.H + 20);
          ctx.stroke();
        }
        ctx.fillStyle = INK;
        ctx.font = '800 ' + Math.min(v.W, v.H) * 0.16 + 'px "Baloo Bhaijaan 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.direction = 'rtl';
        ctx.fillStyle = '#ffffff';
        ctx.lineWidth = 16;
        ctx.strokeStyle = INK;
        ctx.strokeText('خطّوط', w / 2 + 0.075 * v.W, v.H / 2);
        ctx.fillText('خطّوط', w / 2 + 0.075 * v.W, v.H / 2);
        ctx.restore();
      } else if (tr.type === 'fade') {
        ctx.fillStyle = 'rgba(8,6,16,' + cover + ')';
        ctx.fillRect(0, 0, v.W, v.H);
      } else if (tr.type === 'flash') {
        ctx.fillStyle = 'rgba(255,255,255,' + (tr.phase === 'out' ? cover * cover : cover) + ')';
        ctx.fillRect(0, 0, v.W, v.H);
        if (cover > 0.3) {
          ctx.fillStyle = 'rgba(255,210,63,' + (cover - 0.3) + ')';
          star(ctx, v.W / 2, v.H / 2, Math.max(v.W, v.H) * 0.6 * cover, Math.max(v.W, v.H) * 0.25 * cover, 12, cover);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  KS.Renderer = Renderer;
  KS.FORMATS = FORMATS;
})();
