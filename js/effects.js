/* مؤثرات كرتونية: بخار الغضب، العرق، النجوم، علامة التعجب، خطوط السرعة، الغبار، سحابة التبديل، كلمات الارتطام */
(() => {
  const KS = (window.KS = window.KS || {});
  const { clamp, ellipse, star, hash, ease, roundRect } = KS.util;
  const INK = '#1d1a2e';
  const FONT = '"Baloo Bhaijaan 2", "Lalezar", "Cairo", sans-serif';

  function puff(ctx, x, y, r, alpha, fill) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fill || '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ellipse(ctx, x, y, r, r * 0.9);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function comicText(ctx, txt, x, y, size, fill, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.font = '800 ' + size + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.22;
    ctx.strokeStyle = INK;
    ctx.strokeText(txt, 0, 0);
    ctx.fillStyle = fill;
    ctx.fillText(txt, 0, 0);
    ctx.restore();
  }

  function draw(ctx, fx, chars, t, opts) {
    const ch = chars.find((c) => c.def.id === fx.who);
    if (!ch || !ch.state || ch.state.hidden || !ch.rig) return;
    const an = ch.anchors();
    const s = an.scale;
    const u = fx.u || 0;
    ctx.save();
    switch (fx.type) {
      case 'steam': {
        for (let i = 0; i < 2; i++) {
          const ph = ((t * 1.4 + i * 0.5) % 1);
          const side = i ? 1 : -1;
          const x = an.headTop.x + side * 48 * s + side * ph * 30;
          const y = an.headTop.y + 30 * s - ph * 90 * s;
          puff(ctx, x, y, (10 + ph * 22) * s, 1 - ph, '#f4f4f8');
        }
        break;
      }
      case 'sweat': {
        const ph = (t * 0.8) % 1;
        const x = an.side.x, y = an.side.y + ph * 40 * s;
        ctx.globalAlpha = 1 - ph * 0.6;
        ctx.fillStyle = '#7fd3ff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(x, y - 18 * s);
        ctx.quadraticCurveTo(x + 11 * s, y + 2 * s, x, y + 9 * s);
        ctx.quadraticCurveTo(x - 11 * s, y + 2 * s, x, y - 18 * s);
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = 1;
        break;
      }
      case 'tear': {
        for (let i = 0; i < 2; i++) {
          const ph = (t * 1.1 + i * 0.5) % 1;
          const x = an.eye.x + an.dir * (4 + i * 3), y = an.eye.y + 18 * s + ph * 70 * s;
          ctx.globalAlpha = 1 - ph;
          ctx.fillStyle = '#7fd3ff';
          ellipse(ctx, x, y, 6 * s, 9 * s);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        break;
      }
      case 'stars': {
        const c = fx.lying ? an.head : an.headTop;
        for (let i = 0; i < 3; i++) {
          const a = t * 4 + (i * Math.PI * 2) / 3;
          const x = c.x + Math.cos(a) * 62 * s;
          const y = c.y - (fx.lying ? 50 : 10) * s + Math.sin(a) * 16 * s;
          ctx.fillStyle = '#ffd23f';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3;
          star(ctx, x, y, 14 * s, 6 * s, 5, a);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }
      case 'think': {
        const bob = Math.sin(t * 3) * 6;
        const x = an.headTop.x + an.dir * 70 * s, y = an.headTop.y - 40 * s + bob;
        const k = ease.outBack(clamp(u / 0.35, 0, 1));
        ctx.translate(x, y);
        ctx.scale(k, k);
        puff(ctx, -an.dir * 40 * s, 52 * s, 7 * s, 1);
        puff(ctx, -an.dir * 22 * s, 36 * s, 11 * s, 1);
        puff(ctx, 0, 0, 34 * s, 1);
        comicText(ctx, '؟', 0, 2, 44 * s, '#2b59c3', 0);
        break;
      }
      case 'haha': {
        for (let i = 0; i < 2; i++) {
          const ph = (t * 0.9 + i * 0.5) % 1;
          const x = an.headTop.x + (i ? 1 : -1) * (70 + ph * 20) * s;
          const y = an.headTop.y + 10 * s - ph * 80 * s;
          ctx.globalAlpha = Math.min(1, (1 - ph) * 2);
          comicText(ctx, 'ههه', x, y, 34 * s, i ? '#ffd23f' : '#ff7b1c', (i ? 0.2 : -0.2));
        }
        ctx.globalAlpha = 1;
        break;
      }
      case 'sparkle': {
        for (let i = 0; i < 4; i++) {
          const ph = (t * 1.3 + i * 0.25) % 1;
          const a = i * 1.7 + 0.5;
          const x = an.head.x + Math.cos(a) * 110 * s, y = an.head.y + Math.sin(a) * 90 * s;
          const r = Math.sin(ph * Math.PI) * 13 * s;
          ctx.fillStyle = '#ffd23f';
          star(ctx, x, y, r, r * 0.3, 4, 0);
          ctx.fill();
        }
        break;
      }
      case 'shock': {
        if (u > 1.2) break;
        const k = ease.outBack(clamp(u / 0.25, 0, 1));
        const fade = 1 - clamp((u - 0.9) / 0.3, 0, 1);
        ctx.globalAlpha = fade;
        // خطوط الصدمة حول الرأس
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI / 2 + (i - 3) * 0.32;
          const r1 = 85 * s, r2 = (85 + 30 * k) * s;
          ctx.beginPath();
          ctx.moveTo(an.head.x + Math.cos(a) * r1, an.head.y + Math.sin(a) * r1);
          ctx.lineTo(an.head.x + Math.cos(a) * r2, an.head.y + Math.sin(a) * r2);
          ctx.stroke();
        }
        comicText(ctx, '!', an.headTop.x + an.dir * 58 * s, an.headTop.y - 60 * s * k, 90 * s * k, '#e8412c', 0.15 * an.dir);
        ctx.globalAlpha = 1;
        break;
      }
      case 'speed': {
        ctx.strokeStyle = 'rgba(29,26,46,.55)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        const c = an.chest;
        for (let i = 0; i < 6; i++) {
          const ph = (t * 5 + i * 0.37) % 1;
          if (fx.vertical) {
            const x = c.x + (i - 2.5) * 34 * s;
            const len = (fx.strong ? 140 : 70) * s;
            const y0 = c.y + (fx.down ? -200 - ph * 120 : 60 + ph * 120) * s;
            ctx.beginPath();
            ctx.moveTo(x, y0);
            ctx.lineTo(x, y0 + (fx.down ? -len : len));
            ctx.stroke();
          } else {
            const y = c.y + (i - 2.5) * 40 * s + 30 * s;
            const x0 = c.x - (fx.dir || 1) * (90 + ph * 80) * s;
            ctx.beginPath();
            ctx.moveTo(x0, y);
            ctx.lineTo(x0 - (fx.dir || 1) * 90 * s, y);
            ctx.stroke();
          }
        }
        break;
      }
      case 'dust': {
        const f = an.feet;
        const n = fx.big ? 5 : 3;
        for (let i = 0; i < n; i++) {
          const side = i % 2 ? 1 : -1;
          const k = clamp(u / 0.6, 0, 1);
          const x = f.x + side * (30 + k * (fx.big ? 140 : 80) * (1 + i * 0.3)) * s;
          const y = (opts.groundY || 0) - 14 * s - k * 22 * s * (i + 1) * 0.4;
          puff(ctx, x, y, (12 + k * 18) * s * (fx.big ? 1.4 : 1), (1 - k) * 0.95, '#efe6d6');
        }
        break;
      }
      case 'poof': {
        // سحابة دخان كرتونية تغطي الشخصية لحظة تبديل الملابس
        const k = clamp(u / fx.dur, 0, 1);
        const c = an.chest;
        const grow = ease.outBack(clamp(u / 0.14, 0, 1));
        const fade = 1 - clamp((k - 0.45) / 0.55, 0, 1);
        const spread = 1 + Math.max(0, k - 0.35) * 1.4;
        const blobs = [];
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + 0.3;
          blobs.push([c.x + Math.cos(a) * 95 * s * spread, c.y - 50 * s + Math.sin(a) * 150 * s * spread, (70 + hash(i) * 30) * s * grow * (1 - k * 0.4)]);
        }
        blobs.push([c.x, c.y - 50 * s, 120 * s * grow * (1 - k * 0.5)]);
        ctx.globalAlpha = fade;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 9;
        for (const [x, y, r] of blobs) {
          ctx.beginPath();
          ctx.arc(x, y, Math.max(1, r), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#ffffff';
        for (const [x, y, r] of blobs) {
          ctx.beginPath();
          ctx.arc(x, y, Math.max(1, r), 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < 6; i++) {
          const a = i * 1.1 + k * 3;
          ctx.fillStyle = '#ffd23f';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3;
          star(ctx, c.x + Math.cos(a) * (130 + k * 120) * s, c.y - 50 * s + Math.sin(a) * (170 + k * 90) * s, 18 * s * grow, 7 * s * grow, 5, a);
          ctx.fill();
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        break;
      }
      case 'impact': {
        if (!opts.comicWords) break;
        const k = ease.outBack(clamp(u / 0.22, 0, 1));
        const fade = 1 - clamp((u - fx.dur + 0.25) / 0.25, 0, 1);
        const f = an.feet;
        const x = f.x + an.dir * 150 * s, y = (opts.groundY || 0) - 170 * s;
        ctx.globalAlpha = fade;
        ctx.translate(x, y);
        ctx.rotate(-0.12);
        ctx.scale(k, k);
        ctx.fillStyle = '#ffd23f';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6;
        star(ctx, 0, 0, 120 * s, 70 * s, 12, 0.2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e8412c';
        star(ctx, 0, 0, 92 * s, 58 * s, 12, 0.45);
        ctx.fill();
        comicText(ctx, fx.text || 'طاخ!', 0, 4, 58 * s, '#ffffff', 0);
        ctx.globalAlpha = 1;
        break;
      }
    }
    ctx.restore();
  }

  KS.effects = { draw, comicText };
})();
