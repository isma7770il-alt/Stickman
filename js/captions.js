/* الترجمة العربية المتحركة كلمة بكلمة بأسلوب القنوات الفيروسية */
(() => {
  const KS = (window.KS = window.KS || {});
  const { clamp, ease, roundRect, hash } = KS.util;
  const INK = '#1d1a2e';

  const STYLES = {
    viral: { name: 'فيروسي', font: '"Lalezar", "Baloo Bhaijaan 2", "Cairo", sans-serif', weight: '400', reveal: true },
    box: { name: 'صندوق', font: '"Baloo Bhaijaan 2", "Cairo", sans-serif', weight: '800', reveal: false },
    comic: { name: 'كوميك', font: '"Baloo Bhaijaan 2", "Lalezar", "Cairo", sans-serif', weight: '800', reveal: true },
  };
  const COMIC_COLORS = ['#ffd23f', '#4cc9f0', '#ff7b1c', '#7cf07c', '#ff4fa3'];

  function draw(ctx, cap, v, opts, t, speakerColor) {
    if (!cap || !opts.on) return;
    const st = STYLES[opts.style] || STYLES.viral;
    const portrait = v.H > v.W;
    let fs = (portrait ? 104 : 86) * (opts.size || 1);
    const maxW = v.W * (portrait ? 0.86 : 0.8);
    const posY = { top: portrait ? 0.3 : opts.titleOn ? 0.255 : 0.17, middle: portrait ? 0.56 : 0.5, bottom: portrait ? 0.76 : 0.86 }[opts.pos || 'bottom'];
    const y = v.H * posY;
    const active = speakerColor || '#ffe14d';
    const words = cap.words;

    const setFont = (size) => (ctx.font = st.weight + ' ' + size + 'px ' + st.font);
    // قياس الكلمات وتصغير الخط إذا كان السطر طويلاً
    let widths, gap, total;
    for (let k = 0; k < 6; k++) {
      setFont(fs);
      widths = words.map((w) => ctx.measureText(w.text).width * (w.emph ? 1.15 : 1));
      gap = fs * 0.3;
      total = widths.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
      if (total <= maxW) break;
      fs *= maxW / total;
    }
    ctx.save();
    ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.lineJoin = 'round';
    // من اليمين إلى اليسار
    let x = v.W / 2 + total / 2;
    const pageRot = st === STYLES.comic ? 0 : (hash(cap.line.id * 13 + cap.page) - 0.5) * 0.05;
    words.forEach((w, i) => {
      const ww = widths[i];
      const cx = x - ww / 2;
      x -= ww + gap;
      const since = t - w.start;
      if (st.reveal && since < -0.02) return;
      let sc = 1;
      if (st.reveal) {
        const p = clamp(since / 0.16, 0, 1);
        sc = 0.55 + 0.45 * ease.outBack(p);
      }
      if (w.active) sc *= 1 + 0.12 * Math.max(0, 1 - since / 0.25) + 0.06;
      if (w.emph) sc *= 1.15;
      const size = fs * sc / (w.emph ? 1.15 : 1) * (w.emph ? 1.15 : 1);
      ctx.save();
      ctx.translate(cx, y);
      let rot = pageRot;
      if (st === STYLES.comic) rot = (hash(i * 7 + cap.line.id) - 0.5) * 0.16 + (w.active ? Math.sin(t * 12) * 0.03 : 0);
      ctx.rotate(rot);
      ctx.font = st.weight + ' ' + size + 'px ' + st.font;
      let fill = '#ffffff';
      if (st === STYLES.viral) {
        fill = w.active ? active : w.emph ? '#ff5a36' : '#ffffff';
      } else if (st === STYLES.box) {
        fill = '#ffffff';
        if (w.active) {
          const bw = ww * (sc / (w.emph ? 1.15 : 1)) + size * 0.42, bh = size * 1.18;
          ctx.save();
          ctx.rotate(-0.03);
          roundRect(ctx, -bw / 2, -bh / 2 + size * 0.04, bw, bh, size * 0.24);
          ctx.fillStyle = INK;
          ctx.fill();
          roundRect(ctx, -bw / 2 + 5, -bh / 2 + size * 0.04 + 5, bw - 10, bh - 10, size * 0.2);
          ctx.fillStyle = speakerColor && speakerColor !== '#ffe14d' ? speakerColor : '#7b4fd6';
          ctx.fill();
          ctx.restore();
          fill = '#ffffff';
        }
      } else {
        fill = COMIC_COLORS[(i + cap.page) % COMIC_COLORS.length];
        if (w.active) fill = '#ffffff';
      }
      // ظل سفلي + حد أسود سميك
      ctx.lineWidth = size * (st === STYLES.box ? 0.16 : 0.22);
      ctx.strokeStyle = INK;
      ctx.fillStyle = INK;
      ctx.strokeText(w.text, 0, size * 0.09);
      ctx.fillText(w.text, 0, size * 0.09);
      ctx.strokeText(w.text, 0, 0);
      ctx.fillStyle = fill;
      ctx.fillText(w.text, 0, 0);
      ctx.restore();
    });
    ctx.restore();
  }

  // عنوان علوي للشورتس
  function drawTitle(ctx, title, v, t) {
    if (!title) return;
    const portrait = v.H > v.W;
    ctx.save();
    ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let fs = portrait ? 74 : 54;
    const font = (s) => '800 ' + s + 'px "Baloo Bhaijaan 2", "Cairo", sans-serif';
    ctx.font = font(fs);
    const maxW = v.W * (portrait ? 0.84 : 0.6);
    let w = ctx.measureText(title).width;
    if (w > maxW) {
      fs *= maxW / w;
      ctx.font = font(fs);
      w = ctx.measureText(title).width;
    }
    const k = ease.outBack(clamp(t / 0.6, 0, 1));
    const bx = v.W / 2, by = portrait ? v.H * 0.105 : v.H * 0.09;
    ctx.translate(bx, by);
    ctx.scale(k, k);
    ctx.rotate(-0.015);
    const pw = w + fs * 1.1, ph = fs * 1.55;
    roundRect(ctx, -pw / 2, -ph / 2 + 8, pw, ph, ph * 0.3);
    ctx.fillStyle = INK;
    ctx.fill();
    roundRect(ctx, -pw / 2, -ph / 2, pw, ph, ph * 0.3);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillText(title, 0, fs * 0.06);
    ctx.restore();
  }

  KS.captions = { draw, drawTitle, STYLES };
})();
