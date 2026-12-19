/* خلفيات كرتونية مرسومة باليد برمجياً، بطبقات عمق (Parallax) */
(() => {
  const KS = (window.KS = window.KS || {});
  const { ellipse, roundRect, star, hash, shade } = KS.util;
  const INK = '#1d1a2e';
  const FONT = '"Baloo Bhaijaan 2", "Cairo", sans-serif';

  // طبقة بعمق p: 0 = ثابتة مع الشاشة، 1 = تتحرك مع العالم
  function layer(ctx, v, cam, p, fn) {
    ctx.save();
    const z = v.refZoom + (cam.zoom - v.refZoom) * p;
    const S = v.base * z;
    ctx.translate(v.W / 2, v.H / 2);
    ctx.rotate(cam.rot * p);
    ctx.scale(S, S);
    const cx = cam.x * p, cy = cam.y * p + v.refY * (1 - p);
    ctx.translate(-cx, -cy);
    fn(ctx);
    ctx.restore();
  }

  function screenFill(ctx, v, fill) {
    ctx.save();
    ctx.setTransform(v.k, 0, 0, v.k, 0, 0);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, v.W, v.H);
    ctx.restore();
  }

  function skyGradient(ctx, v, top, bottom) {
    const g = ctx.createLinearGradient(0, 0, 0, v.H);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    screenFill(ctx, v, g);
  }

  function inked(ctx, fill, lw) {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw || 5;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function cloud(ctx, x, y, s) {
    ctx.beginPath();
    ctx.arc(x - 60 * s, y, 40 * s, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(x - 20 * s, y - 38 * s, 48 * s, Math.PI, Math.PI * 1.85);
    ctx.arc(x + 40 * s, y - 24 * s, 42 * s, Math.PI * 1.2, Math.PI * 1.95);
    ctx.arc(x + 70 * s, y, 36 * s, Math.PI * 1.5, Math.PI * 0.5);
    ctx.closePath();
    inked(ctx, '#ffffff', 4);
  }

  function floor(ctx, color, lineColor, step) {
    ctx.fillStyle = color;
    ctx.fillRect(-4000, 0, 8000, 3000);
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let y = 40; y < 1400; y += step) {
      ctx.moveTo(-4000, y);
      ctx.lineTo(4000, y);
    }
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-4000, 0);
    ctx.lineTo(4000, 0);
    ctx.stroke();
  }

  function plant(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const leaves = [[-0.9, 1], [-0.45, 1.25], [0, 1.4], [0.45, 1.25], [0.9, 1]];
    for (const [a, l] of leaves) {
      ctx.save();
      ctx.rotate(a * 0.7);
      ctx.beginPath();
      ctx.moveTo(0, -80);
      ctx.quadraticCurveTo(40, -80 - 110 * l, 0, -80 - 190 * l);
      ctx.quadraticCurveTo(-40, -80 - 110 * l, 0, -80);
      inked(ctx, a === 0 ? '#3aa655' : '#4cbb63', 4);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(-60, -100);
    ctx.lineTo(60, -100);
    ctx.lineTo(45, 0);
    ctx.lineTo(-45, 0);
    ctx.closePath();
    inked(ctx, '#e0734a', 5);
    ctx.restore();
  }

  function tree(ctx, x, s, col) {
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(s, s);
    roundRect(ctx, -22, -260, 44, 262, 14);
    inked(ctx, '#9b6a3c', 5);
    ctx.beginPath();
    ctx.arc(-70, -300, 95, 0, Math.PI * 2);
    ctx.moveTo(140, -330);
    ctx.arc(60, -330, 110, 0, Math.PI * 2);
    ctx.moveTo(80, -430);
    ctx.arc(0, -430, 100, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-70, -300, 95, 0, Math.PI * 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(60, -330, 110, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -430, 100, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-70, -300, 92, 0, Math.PI * 2);
    ctx.arc(60, -330, 107, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -430, 97, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ellipse(ctx, -30, -470, 40, 22, -0.4);
    ctx.fill();
    ctx.restore();
  }

  // ===== غرفة اليوتيوبر =====
  function room(ctx, v, cam, t) {
    screenFill(ctx, v, '#5ec4b6');
    layer(ctx, v, cam, 0.9, (c) => {
      // جدار مخطط
      c.fillStyle = '#5ec4b6';
      c.fillRect(-3000, -2400, 6000, 2400);
      c.fillStyle = '#56b9ab';
      for (let x = -3000; x < 3000; x += 160) c.fillRect(x, -2400, 70, 2400);
      // نافذة
      c.save();
      c.translate(-620, -780);
      roundRect(c, -170, -150, 340, 300, 14);
      inked(c, '#bfeaff', 7);
      c.save();
      roundRect(c, -170, -150, 340, 300, 14);
      c.clip();
      const cx = ((t * 18) % 500) - 250;
      cloud(c, cx, -30, 0.7);
      cloud(c, cx - 420, 70, 0.55);
      c.restore();
      c.strokeStyle = INK;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(0, -150);
      c.lineTo(0, 150);
      c.moveTo(-170, 0);
      c.lineTo(170, 0);
      c.stroke();
      // ستائر
      for (const sd of [-1, 1]) {
        c.beginPath();
        c.moveTo(sd * 150, -175);
        c.quadraticCurveTo(sd * 250, 0, sd * 200, 190);
        c.lineTo(sd * 260, 190);
        c.quadraticCurveTo(sd * 300, 0, sd * 250, -175);
        c.closePath();
        inked(c, '#e8412c', 5);
      }
      roundRect(c, -230, -185, 460, 22, 10);
      inked(c, '#8a5a2b', 5);
      c.restore();
      // لافتة نيون
      c.save();
      c.translate(60, -880);
      c.font = '800 130px ' + FONT;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.direction = 'rtl';
      const flick = 0.85 + 0.15 * Math.sin(t * 9) * (hash(Math.floor(t * 3)) > 0.85 ? 1 : 0);
      c.lineJoin = 'round';
      c.strokeStyle = 'rgba(255,79,163,' + 0.18 * flick + ')';
      c.lineWidth = 34;
      c.strokeText('خطّوط', 0, 0);
      c.strokeStyle = 'rgba(255,79,163,' + 0.35 * flick + ')';
      c.lineWidth = 18;
      c.strokeText('خطّوط', 0, 0);
      c.strokeStyle = '#ff4fa3';
      c.lineWidth = 8;
      c.strokeText('خطّوط', 0, 0);
      c.fillStyle = '#ffe3f2';
      c.fillText('خطّوط', 0, 0);
      c.restore();
      // رف بأشياء
      c.save();
      c.translate(560, -640);
      roundRect(c, -220, 0, 440, 26, 6);
      inked(c, '#b8743a', 5);
      // كتب
      const books = ['#e8412c', '#ffd23f', '#2b59c3', '#3aa655'];
      books.forEach((col, i) => {
        roundRect(c, -200 + i * 34, -110 + (i % 2) * 14, 30, 110 - (i % 2) * 14, 4);
        inked(c, col, 4);
      });
      // كأس ذهبي
      c.beginPath();
      c.moveTo(20, -120);
      c.lineTo(100, -120);
      c.quadraticCurveTo(100, -60, 60, -50);
      c.quadraticCurveTo(20, -60, 20, -120);
      c.closePath();
      inked(c, '#ffc93c', 4);
      roundRect(c, 50, -50, 20, 30, 3);
      inked(c, '#ffc93c', 4);
      roundRect(c, 32, -22, 56, 22, 4);
      inked(c, '#8a5a2b', 4);
      c.fillStyle = '#fff6';
      star(c, 60, -95, 14, 6, 5, 0);
      c.fill();
      plant(c, 165, 0, 0.42);
      c.restore();
      // ضوء دائري (Ring light)
      c.save();
      c.translate(-1180, -520);
      c.strokeStyle = INK;
      c.lineWidth = 12;
      c.beginPath();
      c.moveTo(0, 120);
      c.lineTo(0, 520);
      c.moveTo(0, 520);
      c.lineTo(-90, 600);
      c.moveTo(0, 520);
      c.lineTo(90, 600);
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.35)';
      c.lineWidth = 70;
      c.beginPath();
      c.arc(0, 0, 120, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = INK;
      c.lineWidth = 36;
      c.stroke();
      c.strokeStyle = '#fffbe8';
      c.lineWidth = 24;
      c.stroke();
      c.restore();
      // مكتب وشاشة
      c.save();
      c.translate(1150, 0);
      roundRect(c, -260, -340, 520, 34, 8);
      inked(c, '#8a5a2b', 5);
      roundRect(c, -240, -306, 30, 306, 6);
      inked(c, '#6f4520', 5);
      roundRect(c, 210, -306, 30, 306, 6);
      inked(c, '#6f4520', 5);
      roundRect(c, -170, -620, 340, 220, 14);
      inked(c, '#2a2740', 6);
      roundRect(c, -150, -600, 300, 180, 6);
      c.fillStyle = '#ff7b1c';
      c.fill();
      // موجة صوت على الشاشة
      c.strokeStyle = '#fff';
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.beginPath();
      for (let i = 0; i < 9; i++) {
        const h = 20 + 50 * Math.abs(Math.sin(t * 4 + i * 0.9));
        c.moveTo(-110 + i * 27, -510 - h / 2);
        c.lineTo(-110 + i * 27, -510 + h / 2);
      }
      c.stroke();
      roundRect(c, -20, -400, 40, 60, 4);
      inked(c, '#2a2740', 5);
      c.restore();
      plant(c, 1650, 0, 1);
      plant(c, -1650, 0, 0.9);
    });
    layer(ctx, v, cam, 1, (c) => {
      floor(c, '#d08b52', '#bd7a44', 90);
      c.strokeStyle = '#bd7a44';
      c.lineWidth = 4;
      c.beginPath();
      for (let x = -4000; x < 4000; x += 380) {
        for (let r = 0; r < 14; r++) {
          const xx = x + (r % 2) * 190;
          c.moveTo(xx, 40 + r * 90);
          c.lineTo(xx, 130 + r * 90);
        }
      }
      c.stroke();
      // سجادة
      ellipse(c, 0, 70, 720, 70);
      inked(c, '#ff7b1c', 6);
      ellipse(c, 0, 70, 600, 52);
      c.fillStyle = '#ffd23f';
      c.fill();
      ellipse(c, 0, 70, 470, 36);
      c.fillStyle = '#ff7b1c';
      c.fill();
    });
  }

  // ===== المطبخ =====
  function kitchen(ctx, v, cam, t) {
    screenFill(ctx, v, '#f3efe6');
    layer(ctx, v, cam, 0.92, (c) => {
      c.fillStyle = '#f3efe6';
      c.fillRect(-3000, -2400, 6000, 2400);
      // بلاط
      c.strokeStyle = '#ddd5c4';
      c.lineWidth = 3;
      c.beginPath();
      for (let x = -3000; x <= 3000; x += 90) {
        c.moveTo(x, -650);
        c.lineTo(x, -330);
      }
      for (let y = -650; y <= -330; y += 80) {
        c.moveTo(-3000, y);
        c.lineTo(3000, y);
      }
      c.stroke();
      c.fillStyle = '#4cc9f0';
      c.fillRect(-3000, -420, 6000, 30);
      // خزائن علوية
      for (const [x0, x1] of [[-1900, -350], [350, 1900]]) {
        roundRect(c, x0, -1100, x1 - x0, 380, 12);
        inked(c, '#e8a35c', 6);
        for (let x = x0; x < x1 - 10; x += 260) {
          roundRect(c, x + 16, -1080, 228, 340, 8);
          c.strokeStyle = '#c4823f';
          c.lineWidth = 5;
          c.stroke();
          c.fillStyle = INK;
          ellipse(c, x + 225, -780, 8, 8);
          c.fill();
        }
      }
      // نافذة
      c.save();
      c.translate(0, -880);
      roundRect(c, -230, -190, 460, 340, 16);
      inked(c, '#bfeaff', 7);
      c.save();
      roundRect(c, -230, -190, 460, 340, 16);
      c.clip();
      c.fillStyle = '#8fd16a';
      ellipse(c, -60, 180, 260, 120);
      c.fill();
      cloud(c, ((t * 15) % 600) - 300, -70, 0.6);
      c.restore();
      c.strokeStyle = INK;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(0, -190);
      c.lineTo(0, 150);
      c.stroke();
      plant(c, 150, 175, 0.35);
      c.restore();
      // رف أواني معلقة
      c.save();
      c.translate(-900, -640);
      c.strokeStyle = INK;
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(-200, 0);
      c.lineTo(200, 0);
      c.stroke();
      [-140, -20, 110].forEach((x, i) => {
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, 30);
        c.stroke();
        roundRect(c, x - 8, 30, 16, 60, 6);
        inked(c, '#7a4a24', 4);
        ellipse(c, x, 130 + i * 6, 46 + i * 8, 44 + i * 8);
        inked(c, i === 1 ? '#e8412c' : '#3b3a46', 5);
      });
      c.restore();
      // ثلاجة
      c.save();
      c.translate(-1450, 0);
      roundRect(c, -170, -1000, 340, 1000, 26);
      inked(c, '#e8f4ff', 6);
      c.strokeStyle = INK;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(-170, -640);
      c.lineTo(170, -640);
      c.stroke();
      roundRect(c, 120, -900, 18, 180, 8);
      inked(c, '#9aa5b1', 4);
      roundRect(c, 120, -560, 18, 220, 8);
      inked(c, '#9aa5b1', 4);
      ['#e8412c', '#ffd23f', '#3aa655'].forEach((col, i) => {
        ellipse(c, -90 + i * 50, -800 + (i % 2) * 40, 16, 16);
        inked(c, col, 3.5);
      });
      c.restore();
      // سطح العمل والخزائن السفلية
      roundRect(c, -1250, -340, 3200, 60, 10);
      inked(c, '#9aa5b1', 6);
      roundRect(c, -1230, -280, 3160, 280, 6);
      inked(c, '#e8a35c', 6);
      for (let x = -1230; x < 1930; x += 316) {
        roundRect(c, x + 14, -262, 288, 244, 8);
        c.strokeStyle = '#c4823f';
        c.lineWidth = 5;
        c.stroke();
        roundRect(c, x + 130, -240, 56, 12, 6);
        inked(c, '#5a5a6a', 3);
      }
      // موقد وقدر يغلي
      c.save();
      c.translate(800, -340);
      roundRect(c, -180, -20, 360, 24, 6);
      inked(c, '#2a2740', 5);
      roundRect(c, -120, -150, 240, 130, 20);
      inked(c, '#e8412c', 6);
      roundRect(c, -140, -170, 280, 30, 12);
      inked(c, '#c22e1d', 5);
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.8 + i / 3) % 1;
        c.globalAlpha = 1 - ph;
        c.fillStyle = '#ffffff';
        c.strokeStyle = 'rgba(29,26,46,.3)';
        c.lineWidth = 3;
        ellipse(c, -60 + i * 60 + Math.sin(t * 2 + i) * 15, -200 - ph * 200, 24 + ph * 26, 20 + ph * 20);
        c.fill();
        c.stroke();
      }
      c.globalAlpha = 1;
      c.restore();
    });
    layer(ctx, v, cam, 1, (c) => {
      c.fillStyle = '#efe7d4';
      c.fillRect(-4000, 0, 8000, 3000);
      c.fillStyle = '#d6c7a6';
      for (let r = 0; r < 14; r++) {
        for (let x = -4000; x < 4000; x += 200) {
          if (((x / 100) + r) % 2 === 0) c.fillRect(x + (r % 2) * 100, r * 100, 100, 100);
        }
      }
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(-4000, 0);
      c.lineTo(4000, 0);
      c.stroke();
    });
  }

  // ===== الحديقة =====
  function park(ctx, v, cam, t) {
    skyGradient(ctx, v, '#4fc1f7', '#c8efff');
    layer(ctx, v, cam, 0.04, (c) => {
      c.save();
      c.translate(950, -1050);
      c.rotate(t * 0.2);
      c.fillStyle = '#ffe066';
      for (let i = 0; i < 12; i++) {
        c.rotate(Math.PI / 6);
        c.beginPath();
        c.moveTo(0, -150);
        c.lineTo(22, -230);
        c.lineTo(-22, -230);
        c.closePath();
        c.fill();
      }
      c.restore();
      ellipse(c, 950, -1050, 120, 120);
      inked(c, '#ffd23f', 6);
    });
    layer(ctx, v, cam, 0.15, (c) => {
      for (let i = 0; i < 6; i++) {
        const x = ((i * 900 + t * (14 + i * 3)) % 5400) - 2700;
        cloud(c, x, -1100 + (i % 3) * 140, 0.9 + (i % 2) * 0.4);
      }
    });
    layer(ctx, v, cam, 0.35, (c) => {
      c.beginPath();
      c.moveTo(-4000, 0);
      for (let x = -4000; x <= 4000; x += 400) c.quadraticCurveTo(x + 200, -380 - 120 * hash(x), x + 400, -60);
      c.lineTo(4000, 800);
      c.lineTo(-4000, 800);
      c.closePath();
      inked(c, '#9ad96f', 6);
    });
    layer(ctx, v, cam, 0.65, (c) => {
      c.fillStyle = '#7fcb5b';
      c.fillRect(-4000, -40, 8000, 1200);
      for (let i = -6; i <= 6; i++) {
        const x = i * 520 + hash(i) * 160;
        tree(c, x, 0.8 + hash(i + 9) * 0.35, i % 2 ? '#4cbb63' : '#3aa655');
      }
    });
    layer(ctx, v, cam, 1, (c) => {
      c.fillStyle = '#6cc24a';
      c.fillRect(-4000, 0, 8000, 3000);
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(-4000, 0);
      c.lineTo(4000, 0);
      c.stroke();
      // عشب وزهور
      c.strokeStyle = '#4e9e33';
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      for (let i = -60; i < 60; i++) {
        const x = i * 70 + hash(i) * 40, y = 30 + hash(i + 3) * 500;
        c.moveTo(x, y);
        c.lineTo(x - 8, y - 26);
        c.moveTo(x + 10, y);
        c.lineTo(x + 16, y - 22);
      }
      c.stroke();
      for (let i = -14; i < 14; i++) {
        const x = i * 260 + hash(i + 5) * 120, y = 60 + hash(i + 7) * 420;
        const col = ['#ff4fa3', '#ffd23f', '#ffffff', '#e8412c'][Math.floor(hash(i) * 4)];
        for (let k = 0; k < 5; k++) {
          ellipse(c, x + Math.cos(k * 1.256) * 12, y + Math.sin(k * 1.256) * 12, 9, 9);
          c.fillStyle = col;
          c.fill();
        }
        ellipse(c, x, y, 7, 7);
        c.fillStyle = '#ff7b1c';
        c.fill();
      }
      // مقعد
      c.save();
      c.translate(-900, 0);
      roundRect(c, -200, -170, 400, 30, 8);
      inked(c, '#c4823f', 5);
      roundRect(c, -200, -260, 400, 30, 8);
      inked(c, '#c4823f', 5);
      for (const x of [-170, 150]) {
        roundRect(c, x, -140, 20, 140, 4);
        inked(c, '#2a2740', 4);
      }
      c.restore();
    });
  }

  // ===== المدينة ليلاً =====
  function city(ctx, v, cam, t) {
    skyGradient(ctx, v, '#141845', '#6a3f8f');
    layer(ctx, v, cam, 0.02, (c) => {
      for (let i = 0; i < 60; i++) {
        const x = (hash(i) - 0.5) * 3600, y = -1700 + hash(i + 50) * 1100;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
        c.fillStyle = 'rgba(255,255,230,' + tw + ')';
        star(c, x, y, 7, 2.5, 4, 0);
        c.fill();
      }
      ellipse(c, -780, -1150, 120, 120);
      inked(c, '#fff4c2', 5);
      c.fillStyle = '#efe0a0';
      ellipse(c, -820, -1180, 22, 22);
      c.fill();
      ellipse(c, -740, -1110, 30, 30);
      c.fill();
    });
    const building = (c, x, w, h, col, seed) => {
      roundRect(c, x, -h, w, h + 10, 6);
      inked(c, col, 5);
      for (let wy = -h + 40; wy < -40; wy += 70) {
        for (let wx = x + 25; wx < x + w - 40; wx += 60) {
          const on = hash(wx * 0.37 + wy * 0.11 + seed) > 0.45;
          c.fillStyle = on ? '#ffd36b' : shade(col, -0.25);
          c.fillRect(wx, wy, 32, 40);
        }
      }
    };
    layer(ctx, v, cam, 0.3, (c) => {
      for (let i = -8; i <= 8; i++) building(c, i * 330 - 120, 280, 500 + hash(i) * 600, '#2a2f6b', 1);
    });
    layer(ctx, v, cam, 0.6, (c) => {
      for (let i = -6; i <= 6; i++) building(c, i * 470 - 160, 380, 380 + hash(i + 20) * 380, '#3a4088', 7);
      // لافتة نيون عربية
      c.save();
      c.translate(560, -560);
      roundRect(c, -150, -55, 300, 110, 16);
      inked(c, '#1a1d44', 5);
      c.font = '800 70px ' + FONT;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.direction = 'rtl';
      c.strokeStyle = 'rgba(76,201,240,.4)';
      c.lineWidth = 16;
      c.strokeText('فلافل', 0, 4);
      c.fillStyle = '#bff0ff';
      c.fillText('فلافل', 0, 4);
      c.restore();
    });
    layer(ctx, v, cam, 1, (c) => {
      c.fillStyle = '#8a8cab';
      c.fillRect(-4000, 0, 8000, 70);
      c.fillStyle = '#3d3f5c';
      c.fillRect(-4000, 70, 8000, 3000);
      c.fillStyle = '#ffd23f';
      for (let x = -4000; x < 4000; x += 300) c.fillRect(x, 250, 150, 18);
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(-4000, 0);
      c.lineTo(4000, 0);
      c.moveTo(-4000, 70);
      c.lineTo(4000, 70);
      c.stroke();
      for (const x of [-1150, 1150]) {
        const g = c.createRadialGradient(x, -560, 10, x, -560, 380);
        g.addColorStop(0, 'rgba(255,230,140,.55)');
        g.addColorStop(1, 'rgba(255,230,140,0)');
        c.fillStyle = g;
        c.fillRect(x - 400, -950, 800, 1000);
        roundRect(c, x - 10, -560, 20, 560, 6);
        inked(c, '#2a2740', 4);
        c.beginPath();
        c.moveTo(x - 50, -560);
        c.lineTo(x + 50, -560);
        c.lineTo(x + 30, -620);
        c.lineTo(x - 30, -620);
        c.closePath();
        inked(c, '#2a2740', 4);
        ellipse(c, x, -555, 24, 12);
        c.fillStyle = '#fff2b0';
        c.fill();
      }
    });
  }

  // ===== الصحراء =====
  function desert(ctx, v, cam, t) {
    skyGradient(ctx, v, '#ff9f43', '#ffe3a3');
    layer(ctx, v, cam, 0.04, (c) => {
      const g = c.createRadialGradient(-600, -760, 60, -600, -760, 420);
      g.addColorStop(0, 'rgba(255,250,220,.9)');
      g.addColorStop(1, 'rgba(255,250,220,0)');
      c.fillStyle = g;
      c.fillRect(-1100, -1250, 1000, 1000);
      ellipse(c, -600, -760, 170, 170);
      inked(c, '#fff3c4', 6);
    });
    const dunes = (c, col, base, amp, seed) => {
      c.beginPath();
      c.moveTo(-4500, base);
      for (let x = -4500; x <= 4500; x += 600) c.quadraticCurveTo(x + 300, base - amp * (0.6 + hash(x + seed) * 0.8), x + 600, base);
      c.lineTo(4500, 1500);
      c.lineTo(-4500, 1500);
      c.closePath();
      inked(c, col, 6);
    };
    layer(ctx, v, cam, 0.3, (c) => {
      dunes(c, '#f0b46a', -120, 320, 1);
      // جمل بعيد
      c.save();
      c.translate(((t * 22) % 3000) - 1500, -330);
      c.scale(0.55, 0.55);
      c.fillStyle = '#b5773b';
      c.beginPath();
      c.ellipse(0, 0, 110, 55, 0, Math.PI, 0);
      c.ellipse(-60, -40, 40, 40, 0, Math.PI, 0);
      c.ellipse(50, -40, 40, 40, 0, Math.PI, 0);
      c.fill();
      c.fillRect(-90, -10, 16, 120);
      c.fillRect(70, -10, 16, 120);
      c.beginPath();
      c.moveTo(100, -10);
      c.quadraticCurveTo(170, -40, 160, -120);
      c.lineTo(200, -130);
      c.lineTo(185, -95);
      c.quadraticCurveTo(190, 10, 110, 20);
      c.fill();
      c.restore();
    });
    layer(ctx, v, cam, 0.62, (c) => {
      dunes(c, '#eaa257', -30, 220, 5);
      // نخلة
      c.save();
      c.translate(900, -60);
      c.strokeStyle = INK;
      c.lineWidth = 34;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(40, -250, -20, -520);
      c.stroke();
      c.strokeStyle = '#a0632f';
      c.lineWidth = 24;
      c.stroke();
      for (let i = 0; i < 6; i++) {
        c.save();
        c.translate(-20, -520);
        c.rotate(-Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(t * 1.5 + i) * 0.04);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(110, -60, 230, 20);
        c.quadraticCurveTo(110, -10, 0, 0);
        inked(c, '#3aa655', 4);
        c.restore();
      }
      c.restore();
    });
    layer(ctx, v, cam, 1, (c) => {
      c.fillStyle = '#f2c27f';
      c.fillRect(-4000, 0, 8000, 3000);
      c.strokeStyle = '#e2ad67';
      c.lineWidth = 5;
      c.beginPath();
      for (let i = -20; i < 20; i++) {
        const x = i * 220 + hash(i) * 100, y = 80 + hash(i + 2) * 500;
        c.moveTo(x - 60, y);
        c.quadraticCurveTo(x, y - 14, x + 60, y);
      }
      c.stroke();
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(-4000, 0);
      c.lineTo(4000, 0);
      c.stroke();
      // صبار
      for (const [x, s] of [[-1100, 1], [1350, 0.8]]) {
        c.save();
        c.translate(x, 0);
        c.scale(s, s);
        roundRect(c, -40, -420, 80, 425, 40);
        inked(c, '#3aa655', 6);
        roundRect(c, -130, -300, 60, 150, 30);
        inked(c, '#3aa655', 6);
        roundRect(c, -110, -190, 90, 50, 25);
        inked(c, '#3aa655', 6);
        roundRect(c, 70, -360, 60, 160, 30);
        inked(c, '#3aa655', 6);
        roundRect(c, 20, -240, 90, 50, 25);
        inked(c, '#3aa655', 6);
        ellipse(c, 0, -430, 18, 14);
        c.fillStyle = '#ff4fa3';
        c.fill();
        c.restore();
      }
    });
  }

  // ===== الفصل الدراسي =====
  function classroom(ctx, v, cam, t) {
    screenFill(ctx, v, '#f4e7c8');
    layer(ctx, v, cam, 0.9, (c) => {
      c.fillStyle = '#f4e7c8';
      c.fillRect(-3000, -2400, 6000, 2400);
      c.fillStyle = '#8fbf8a';
      c.fillRect(-3000, -330, 6000, 330);
      c.strokeStyle = INK;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(-3000, -330);
      c.lineTo(3000, -330);
      c.stroke();
      // سبورة
      c.save();
      c.translate(-80, -760);
      roundRect(c, -640, -260, 1280, 500, 18);
      inked(c, '#a0632f', 7);
      roundRect(c, -610, -230, 1220, 440, 10);
      inked(c, '#2f5d50', 4);
      c.font = '800 92px ' + FONT;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.direction = 'rtl';
      c.fillStyle = 'rgba(255,255,255,.88)';
      c.fillText('درس اليوم', 120, -110);
      c.font = '700 76px ' + FONT;
      c.fillText('١ + ١ = ؟', 160, 40);
      // رسمة طباشير لستيك مان
      c.strokeStyle = 'rgba(255,255,255,.8)';
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(-400, -90, 42, 0, Math.PI * 2);
      c.moveTo(-400, -48);
      c.lineTo(-400, 60);
      c.lineTo(-440, 140);
      c.moveTo(-400, 60);
      c.lineTo(-360, 140);
      c.moveTo(-460, 0);
      c.lineTo(-340, -40);
      c.moveTo(-395, -132);
      c.quadraticCurveTo(-370, -190, -340, -170);
      c.stroke();
      roundRect(c, -300, 200, 160, 18, 6);
      inked(c, '#fff', 3);
      c.restore();
      // ساعة حائط
      c.save();
      c.translate(950, -980);
      ellipse(c, 0, 0, 90, 90);
      inked(c, '#ffffff', 7);
      c.strokeStyle = INK;
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(t * 0.5 - Math.PI / 2) * 60, Math.sin(t * 0.5 - Math.PI / 2) * 60);
      c.moveTo(0, 0);
      c.lineTo(Math.cos(t * 0.04) * 38, Math.sin(t * 0.04) * 38);
      c.stroke();
      c.restore();
      // نافذة
      c.save();
      c.translate(1350, -720);
      roundRect(c, -170, -230, 340, 420, 14);
      inked(c, '#bfeaff', 7);
      c.save();
      roundRect(c, -170, -230, 340, 420, 14);
      c.clip();
      tree(c, 60, 0.6, '#4cbb63');
      c.restore();
      c.strokeStyle = INK;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(0, -230);
      c.lineTo(0, 190);
      c.stroke();
      c.restore();
      // طاولة المعلم
      c.save();
      c.translate(-1250, 0);
      roundRect(c, -260, -330, 520, 40, 8);
      inked(c, '#c4823f', 5);
      roundRect(c, -240, -290, 480, 290, 8);
      inked(c, '#b8743a', 5);
      ellipse(c, 120, -380, 36, 40);
      inked(c, '#e8412c', 4);
      c.restore();
    });
    layer(ctx, v, cam, 1, (c) => floor(c, '#c9a27e', '#b48b66', 90));
  }

  // ===== الشاطئ =====
  function beach(ctx, v, cam, t) {
    skyGradient(ctx, v, '#4fc3ff', '#d4f4ff');
    // الشمس
    layer(ctx, v, cam, 0.04, (c) => {
      const g = c.createRadialGradient(650, -820, 60, 650, -820, 380);
      g.addColorStop(0, 'rgba(255,245,200,.95)');
      g.addColorStop(1, 'rgba(255,245,200,0)');
      c.fillStyle = g;
      c.fillRect(250, -1220, 800, 800);
      c.save();
      c.translate(650, -820);
      c.rotate(t * 0.15);
      c.strokeStyle = 'rgba(255,200,60,.8)';
      c.lineWidth = 12;
      c.lineCap = 'round';
      c.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        c.moveTo(Math.cos(a) * 165, Math.sin(a) * 165);
        c.lineTo(Math.cos(a) * 215, Math.sin(a) * 215);
      }
      c.stroke();
      c.restore();
      ellipse(c, 650, -820, 130, 130);
      inked(c, '#ffd23f', 6);
    });
    // غيوم بطيئة
    layer(ctx, v, cam, 0.1, (c) => {
      for (let i = 0; i < 4; i++) {
        const x = ((t * (14 + i * 4) + i * 900) % 3600) - 1800;
        cloud(c, x, -900 + hash(i + 7) * 260, 0.7 + hash(i + 3) * 0.5);
      }
    });
    // البحر البعيد
    const H0 = -420;
    layer(ctx, v, cam, 0.35, (c) => {
      const g = c.createLinearGradient(0, H0, 0, 200);
      g.addColorStop(0, '#1d7fc9');
      g.addColorStop(1, '#3fb6ec');
      c.fillStyle = g;
      c.fillRect(-4500, H0, 9000, 2200);
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(-4500, H0);
      c.lineTo(4500, H0);
      c.stroke();
      // جزيرة صغيرة
      c.save();
      c.translate(-950, H0);
      c.beginPath();
      c.moveTo(-170, 2);
      c.quadraticCurveTo(0, -110, 170, 2);
      c.closePath();
      inked(c, '#f5cf7a', 5);
      c.strokeStyle = INK;
      c.lineWidth = 16;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(10, -60);
      c.quadraticCurveTo(30, -150, 0, -230);
      c.stroke();
      c.strokeStyle = '#a0632f';
      c.lineWidth = 9;
      c.stroke();
      for (let i = 0; i < 5; i++) {
        c.save();
        c.translate(0, -230);
        c.rotate(-Math.PI / 2 + (i - 2) * 0.62 + Math.sin(t * 1.4 + i) * 0.05);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(55, -30, 115, 10);
        c.quadraticCurveTo(55, -5, 0, 0);
        inked(c, '#3aa655', 3.5);
        c.restore();
      }
      c.restore();
      // قارب شراعي يتمايل
      c.save();
      c.translate(((t * 18) % 4200) - 2100, H0 + 70);
      c.rotate(Math.sin(t * 1.3) * 0.05);
      c.beginPath();
      c.moveTo(-90, -20);
      c.lineTo(90, -20);
      c.lineTo(60, 20);
      c.lineTo(-60, 20);
      c.closePath();
      inked(c, '#e8412c', 5);
      c.beginPath();
      c.moveTo(0, -24);
      c.lineTo(0, -190);
      c.lineTo(80, -40);
      c.closePath();
      inked(c, '#ffffff', 5);
      c.restore();
      // لمعان وأمواج صغيرة تتحرك
      c.strokeStyle = 'rgba(255,255,255,.55)';
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.beginPath();
      for (let i = 0; i < 26; i++) {
        const y = H0 + 50 + hash(i + 11) * 330;
        const x = ((hash(i) * 5000 + t * (20 + hash(i + 5) * 30)) % 5000) - 2500;
        const w = 40 + hash(i + 9) * 50;
        c.moveTo(x - w, y);
        c.quadraticCurveTo(x, y - 14, x + w, y);
      }
      c.stroke();
      // نوارس
      c.strokeStyle = INK;
      c.lineWidth = 6;
      for (let i = 0; i < 3; i++) {
        const x = ((t * (40 + i * 12) + i * 700) % 3400) - 1700;
        const y = -700 - i * 90 + Math.sin(t * 2 + i) * 20;
        const f = Math.sin(t * 7 + i * 2) * 10;
        c.beginPath();
        c.moveTo(x - 34, y - 6 + f);
        c.quadraticCurveTo(x - 16, y - 24 + f, x, y);
        c.quadraticCurveTo(x + 16, y - 24 + f, x + 34, y - 6 + f);
        c.stroke();
      }
    });
    // الموج القريب الذي يصل للشاطئ
    layer(ctx, v, cam, 0.75, (c) => {
      const base = -60;
      const sw = Math.sin(t * 0.9) * 26;
      // رمل مبلول تحت خط الموج
      c.fillStyle = '#e7bf78';
      c.fillRect(-4500, base - 45, 9000, 500);
      const wg = c.createLinearGradient(0, base - 170, 0, base);
      wg.addColorStop(0, 'rgba(95,208,245,0)');
      wg.addColorStop(1, '#5fd0f5');
      c.fillStyle = wg;
      c.beginPath();
      c.moveTo(-4500, base - 170);
      c.lineTo(4500, base - 170);
      c.lineTo(4500, base + sw);
      for (let x = 4500; x >= -4500; x -= 150) c.quadraticCurveTo(x + 75, base + sw + 22, x, base + sw + Math.sin(x * 0.01 + t * 2) * 8);
      c.closePath();
      c.fill();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 10;
      c.lineCap = 'round';
      c.beginPath();
      for (let x = -4500; x <= 4500; x += 150) {
        const y = base + sw + Math.sin(x * 0.01 + t * 2) * 8;
        if (x === -4500) c.moveTo(x, y);
        else c.quadraticCurveTo(x - 75, y + 20, x, y);
      }
      c.stroke();
    });
    // الرمل
    layer(ctx, v, cam, 1, (c) => {
      c.fillStyle = '#f7d794';
      c.fillRect(-4000, 0, 8000, 3000);
      c.fillStyle = 'rgba(214,170,96,.55)';
      for (let i = -40; i < 40; i++) {
        ellipse(c, i * 110 + hash(i) * 80, 60 + hash(i + 4) * 520, 5, 4);
        c.fill();
      }
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(-4000, 0);
      c.lineTo(4000, 0);
      c.stroke();
      // نجمة بحر وصدفة
      c.save();
      c.translate(-520, 170);
      c.rotate(0.3);
      star(c, 0, 0, 34, 15, 5, 0);
      inked(c, '#ff7b6b', 4);
      c.restore();
      c.save();
      c.translate(560, 120);
      c.beginPath();
      c.moveTo(-26, 10);
      c.quadraticCurveTo(0, -42, 26, 10);
      c.closePath();
      inked(c, '#ffe0ef', 4);
      c.strokeStyle = 'rgba(29,26,46,.45)';
      c.lineWidth = 2.5;
      c.beginPath();
      for (let i = -2; i <= 2; i++) {
        c.moveTo(0, 10);
        c.lineTo(i * 9, -16 + Math.abs(i) * 5);
      }
      c.stroke();
      c.restore();
      // شمسية مخططة
      c.save();
      c.translate(-1150, 0);
      c.strokeStyle = INK;
      c.lineWidth = 14;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(30, 10);
      c.lineTo(-20, -430);
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 7;
      c.stroke();
      c.translate(-20, -430);
      c.rotate(-0.12);
      const cols = ['#e8412c', '#ffffff', '#e8412c', '#ffffff', '#e8412c'];
      for (let i = 0; i < 5; i++) {
        const a0 = Math.PI + (i / 5) * Math.PI, a1 = Math.PI + ((i + 1) / 5) * Math.PI;
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, 260, a0, a1);
        c.closePath();
        inked(c, cols[i], 4);
      }
      c.restore();
      // قلعة رمل
      c.save();
      c.translate(1250, 0);
      roundRect(c, -110, -120, 220, 122, 8);
      inked(c, '#efc778', 5);
      for (const x of [-110, 50]) {
        roundRect(c, x, -200, 60, 82, 6);
        inked(c, '#efc778', 5);
      }
      c.beginPath();
      c.moveTo(-30, -2);
      c.lineTo(-30, -60);
      c.quadraticCurveTo(0, -90, 30, -60);
      c.lineTo(30, -2);
      inked(c, '#c9974f', 4);
      c.strokeStyle = INK;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(80, -200);
      c.lineTo(80, -290);
      c.stroke();
      c.beginPath();
      c.moveTo(80, -290);
      c.lineTo(140, -270 + Math.sin(t * 4) * 6);
      c.lineTo(80, -250);
      c.closePath();
      inked(c, '#20b2aa', 3);
      c.restore();
    });
  }

  function green(ctx, v) {
    screenFill(ctx, v, '#00b140');
  }

  const DRAW = { room, kitchen, park, city, desert, classroom, beach, green };

  function draw(ctx, id, v, cam, t) {
    (DRAW[id] || room)(ctx, v, cam, t);
  }

  KS.backgrounds = { draw, layer, list: Object.keys(DRAW) };
})();
