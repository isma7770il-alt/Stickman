/* نظام الملابس والإكسسوارات: قبعات، ملابس، نظارات، أحذية، أدوات، وإضافات */
(() => {
  const KS = (window.KS = window.KS || {});
  const { ellipse, roundRect, shade, star, clamp } = KS.util;
  const INK = '#1d1a2e';
  const R = 58;

  const CATALOG = {
    hat: {
      none: 'بدون', cap: 'كاب', capBack: 'كاب مقلوب', beanie: 'طاقية صوف', tophat: 'قبعة رسمية',
      crown: 'تاج', chef: 'قبعة طاهي', party: 'قبعة حفلة', cowboy: 'قبعة كاوبوي',
      ghutra: 'غترة وعقال', headphones: 'سماعات', wizard: 'قبعة ساحر', nightcap: 'طاقية نوم',
    },
    top: {
      none: 'بدون', tshirt: 'تيشيرت', hoodie: 'هودي', suit: 'بدلة رسمية', thobe: 'ثوب',
      hero: 'زي بطل', labcoat: 'معطف عالِم', chefcoat: 'زي طاهي', dress: 'فستان',
    },
    glasses: { none: 'بدون', round: 'دائرية', sun: 'شمسية', thick: 'سميكة', d3: 'ثلاثية الأبعاد', monocle: 'مونوكل' },
    shoes: { sneakers: 'رياضي', boots: 'بوت', slippers: 'شبشب', formal: 'رسمي', none: 'حافي' },
    prop: {
      none: 'بدون', mic: 'مايكروفون', phone: 'جوال', pan: 'مقلاة', spatula: 'ملعقة طبخ', cup: 'كوب قهوة',
      sign: 'لافتة', balloon: 'بالون', book: 'كتاب', wand: 'عصا سحرية', egg: 'بيضة', pillow: 'مخدة', bottle: 'قارورة ماء',
    },
    face: { none: 'بدون', mustache: 'شنب', curly: 'شنب ملفوف', beard: 'لحية', bandage: 'لاصقة جرح', eyebags: 'هالات سوداء' },
    extra: { none: 'بدون', cape: 'عباءة بطل', scarf: 'وشاح', backpack: 'حقيبة ظهر', bowtie: 'فيونكة', medal: 'ميدالية' },
  };
  const CATEGORY_NAMES = {
    hat: 'القبعة', top: 'الملابس', glasses: 'النظارة', shoes: 'الحذاء', prop: 'في اليد', face: 'الوجه', extra: 'إضافات',
  };

  const PRESETS = {
    normal: { name: 'عادي', o: { hat: 'none', top: 'none', glasses: 'none', shoes: 'sneakers', prop: 'none', face: 'none', extra: 'none' } },
    youtuber: { name: 'يوتيوبر', o: { hat: 'capBack', hatColor: '#1d1a2e', top: 'hoodie', topColor: '#e8412c', glasses: 'none', shoes: 'sneakers', prop: 'mic', face: 'none', extra: 'none' } },
    chef: { name: 'طاهي', o: { hat: 'chef', top: 'chefcoat', topColor: '#ffffff', glasses: 'none', shoes: 'sneakers', prop: 'pan', face: 'curly', extra: 'none' } },
    hero: { name: 'بطل خارق', o: { hat: 'none', top: 'hero', topColor: '#2b59c3', glasses: 'none', shoes: 'boots', shoeColor: '#e8412c', prop: 'none', face: 'none', extra: 'cape', extraColor: '#e8412c' } },
    business: { name: 'رجل أعمال', o: { hat: 'none', top: 'suit', topColor: '#2d3142', glasses: 'none', shoes: 'formal', prop: 'phone', face: 'none', extra: 'none' } },
    traditional: { name: 'تقليدي', o: { hat: 'ghutra', top: 'thobe', topColor: '#fbfbf6', glasses: 'none', shoes: 'slippers', shoeColor: '#8a5a2b', prop: 'cup', face: 'mustache', extra: 'none' } },
    scientist: { name: 'عالِم', o: { hat: 'none', top: 'labcoat', topColor: '#ffffff', glasses: 'round', shoes: 'formal', prop: 'book', face: 'none', extra: 'none' } },
    party: { name: 'حفلة', o: { hat: 'party', hatColor: '#ff4fa3', top: 'tshirt', topColor: '#ffd23f', glasses: 'none', shoes: 'sneakers', prop: 'balloon', face: 'none', extra: 'bowtie', extraColor: '#e8412c' } },
    wizard: { name: 'ساحر', o: { hat: 'wizard', hatColor: '#5b3fc4', top: 'none', glasses: 'none', shoes: 'sneakers', prop: 'wand', face: 'beard', extra: 'cape', extraColor: '#5b3fc4' } },
    summer: { name: 'صيفي', o: { hat: 'cap', hatColor: '#ffd23f', top: 'tshirt', topColor: '#20b2aa', glasses: 'sun', shoes: 'slippers', shoeColor: '#ff7b1c', prop: 'cup', face: 'none', extra: 'none' } },
    pajama: { name: 'بيجامة', o: { hat: 'nightcap', hatColor: '#5b7fe0', top: 'tshirt', topColor: '#9cc4ff', glasses: 'none', shoes: 'slippers', shoeColor: '#5b7fe0', prop: 'pillow', face: 'none', extra: 'none' } },
    student: { name: 'طالب', o: { hat: 'none', top: 'tshirt', topColor: '#2b59c3', glasses: 'thick', shoes: 'sneakers', prop: 'book', face: 'none', extra: 'backpack', extraColor: '#e8412c' } },
  };

  const COLORS = ['#e8412c', '#ff7b1c', '#ffd23f', '#3aa655', '#20b2aa', '#2b59c3', '#5b3fc4', '#ff4fa3', '#ffffff', '#8a5a2b', '#2d3142', '#1d1a2e'];

  function applyPreset(outfit, presetId) {
    const p = PRESETS[presetId];
    if (!p) return outfit;
    return Object.assign({}, outfit, p.o);
  }

  // ===== أدوات =====
  function inkFill(ctx, fill, lw) {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw || 4.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  function torsoFrame(ctx, rig) {
    ctx.translate(rig.hip.x, rig.hip.y);
    ctx.rotate(rig.lean);
  }
  function curvePath(ctx, a, b, c, endT) {
    // نقطة على المنحنى المطاطي عند endT (0..1)
    const qx = 2 * b.x - (a.x + c.x) / 2, qy = 2 * b.y - (a.y + c.y) / 2;
    const n = 10;
    ctx.moveTo(a.x, a.y);
    for (let i = 1; i <= n; i++) {
      const t = (i / n) * endT, u = 1 - t;
      ctx.lineTo(u * u * a.x + 2 * u * t * qx + t * t * c.x, u * u * a.y + 2 * u * t * qy + t * t * c.y);
    }
  }

  // ===== ما خلف الجسم: عباءة، حقيبة =====
  function drawBehind(I) {
    const { ctx, rig, outfit, phys, time } = I;
    if (outfit.extra === 'cape') {
      const col = outfit.extraColor || '#e8412c';
      ctx.save();
      const sh = rig.shoulder;
      ctx.translate(sh.x - 6, sh.y - 4);
      const L = 62;
      const pts = [{ x: 0, y: 0 }];
      let ang = 0, x = 0, y = 0;
      phys.cape.forEach((c, i) => {
        ang = c.v + rig.lean * 0.5;
        x += -Math.sin(ang) * L;
        y += Math.cos(ang) * L;
        pts.push({ x, y });
      });
      const w0 = 16, w1 = 46;
      ctx.beginPath();
      ctx.moveTo(pts[0].x + w0 * 0.6, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        const w = w0 + ((w1 - w0) * i) / (pts.length - 1);
        ctx.lineTo(pts[i].x + w * 0.5, pts[i].y + w * 0.1);
      }
      const last = pts[pts.length - 1];
      const wave = Math.sin(time * 8) * 5;
      ctx.quadraticCurveTo(last.x, last.y + 12 + wave, last.x - w1 * 0.6, last.y - 4);
      for (let i = pts.length - 2; i >= 0; i--) {
        const w = w0 + ((w1 - w0) * i) / (pts.length - 1);
        ctx.lineTo(pts[i].x - w * 0.7, pts[i].y);
      }
      ctx.closePath();
      inkFill(ctx, col, 4.5);
      ctx.restore();
    }
    if (outfit.extra === 'backpack') {
      const col = outfit.extraColor || '#e8412c';
      ctx.save();
      torsoFrame(ctx, rig);
      roundRect(ctx, -46, -rig.T + 18, 36, 78, 12);
      inkFill(ctx, col, 4.5);
      roundRect(ctx, -50, -rig.T + 58, 22, 30, 8);
      inkFill(ctx, shade(col, -0.2), 4);
      ctx.restore();
    }
    if (outfit.top === 'hoodie') {
      // ظهر القلنسوة خلف الرقبة
      ctx.save();
      torsoFrame(ctx, rig);
      ellipse(ctx, -14, -rig.T - 2, 30, 20);
      inkFill(ctx, shade(outfit.topColor || '#e8412c', -0.15), 4.5);
      ctx.restore();
    }
    if (outfit.hat === 'ghutra') {
      // طرف الغترة المتدلي خلف الظهر
      ctx.save();
      torsoFrame(ctx, rig);
      ctx.beginPath();
      ctx.moveTo(-30, -rig.T - 30);
      ctx.quadraticCurveTo(-62, -rig.T + 30, -48, -rig.T + 75);
      ctx.lineTo(-6, -rig.T + 60);
      ctx.lineTo(4, -rig.T - 10);
      ctx.closePath();
      inkFill(ctx, '#fbfbf6', 4.5);
      ctx.restore();
    }
  }

  // ===== الأكمام =====
  const SLEEVES = { tshirt: 0.62, hoodie: 1.85, suit: 1.88, thobe: 1.86, hero: 1.9, labcoat: 1.86, chefcoat: 1.86, dress: 0.4 };
  function drawSleeve(I, arm, under) {
    const { ctx, outfit } = I;
    const len = SLEEVES[outfit.top];
    if (!len) return;
    const col = outfit.topColor || '#e8412c';
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (len <= 1) {
      curvePath(ctx, arm.s, arm.e, arm.e, 1);
      // نصف الذراع العلوية فقط
      ctx.beginPath();
      const ex = arm.s.x + (arm.e.x - arm.s.x) * len, ey = arm.s.y + (arm.e.y - arm.s.y) * len;
      ctx.moveTo(arm.s.x, arm.s.y);
      ctx.lineTo(ex, ey);
    } else {
      curvePath(ctx, arm.s, arm.e, arm.h, len / 2);
    }
    if (under) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 27;
    } else {
      ctx.strokeStyle = col;
      ctx.lineWidth = 18;
    }
    ctx.stroke();
    if (!under && outfit.top === 'hoodie') {
      // حافة الكم
      const t = len / 2;
      const qx = 2 * arm.e.x - (arm.s.x + arm.h.x) / 2, qy = 2 * arm.e.y - (arm.s.y + arm.h.y) / 2;
      const u = 1 - t;
      const px = u * u * arm.s.x + 2 * u * t * qx + t * t * arm.h.x;
      const py = u * u * arm.s.y + 2 * u * t * qy + t * t * arm.h.y;
      ctx.fillStyle = shade(col, -0.2);
      ellipse(ctx, px, py, 10, 10);
      ctx.fill();
    }
    ctx.restore();
  }

  // ===== البنطال (للبدلة والبطل) =====
  function drawPants(I, leg) {
    const { ctx, outfit } = I;
    let col = null;
    if (outfit.top === 'suit') col = shade(outfit.topColor || '#2d3142', -0.1);
    else if (outfit.top === 'hero') col = outfit.topColor || '#2b59c3';
    if (!col) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    curvePath(ctx, leg.hip, leg.knee, leg.foot, 0.9);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 26;
    ctx.stroke();
    ctx.beginPath();
    curvePath(ctx, leg.hip, leg.knee, leg.foot, 0.9);
    ctx.strokeStyle = col;
    ctx.lineWidth = 17;
    ctx.stroke();
    ctx.restore();
  }

  // ===== الأحذية =====
  function drawShoe(I, leg, isBack) {
    const { ctx, outfit } = I;
    const type = outfit.shoes || 'sneakers';
    const col = outfit.shoeColor || '#ff7b1c';
    ctx.save();
    ctx.translate(leg.foot.x, leg.foot.y);
    ctx.rotate(leg.footAngle || 0);
    if (isBack) ctx.globalAlpha = 1;
    if (type === 'none') {
      ellipse(ctx, 8, -4, 16, 7);
      inkFill(ctx, I.def.skin, 4);
    } else if (type === 'boots') {
      ctx.beginPath();
      ctx.moveTo(-12, -36);
      ctx.lineTo(10, -36);
      ctx.lineTo(12, -14);
      ctx.quadraticCurveTo(34, -14, 34, -2);
      ctx.lineTo(34, 2);
      ctx.lineTo(-14, 2);
      ctx.closePath();
      inkFill(ctx, col, 4.5);
      ctx.fillStyle = shade(col, -0.3);
      ctx.fillRect(-12, -36, 22, 7);
    } else if (type === 'slippers') {
      roundRect(ctx, -14, -5, 46, 8, 4);
      inkFill(ctx, col, 4);
      ctx.beginPath();
      ctx.moveTo(4, -4);
      ctx.quadraticCurveTo(14, -20, 24, -4);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9;
      ctx.stroke();
      ctx.strokeStyle = shade(col, 0.2);
      ctx.lineWidth = 5;
      ctx.stroke();
      ellipse(ctx, 30, -6, 5, 4);
      inkFill(ctx, I.def.skin, 3);
    } else if (type === 'formal') {
      ctx.beginPath();
      ctx.moveTo(-12, -14);
      ctx.quadraticCurveTo(6, -20, 22, -10);
      ctx.quadraticCurveTo(38, -5, 38, 1);
      ctx.lineTo(-13, 1);
      ctx.closePath();
      inkFill(ctx, '#15131f', 4);
      ctx.strokeStyle = 'rgba(255,255,255,.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(10, -13);
      ctx.quadraticCurveTo(20, -11, 26, -8);
      ctx.stroke();
    } else {
      // حذاء رياضي بنعل أبيض
      ctx.beginPath();
      ctx.moveTo(-13, -18);
      ctx.quadraticCurveTo(0, -24, 14, -16);
      ctx.quadraticCurveTo(34, -12, 34, -2);
      ctx.lineTo(34, 1);
      ctx.lineTo(-15, 1);
      ctx.quadraticCurveTo(-18, -10, -13, -18);
      ctx.closePath();
      inkFill(ctx, col, 4.5);
      roundRect(ctx, -15, -6, 50, 8, 4);
      inkFill(ctx, '#ffffff', 3.5);
      ctx.fillStyle = '#ffffff';
      ellipse(ctx, 6, -15, 3, 3);
      ctx.fill();
      ellipse(ctx, 14, -13, 3, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  // ===== الملابس العلوية =====
  function drawTop(I) {
    const { ctx, rig, outfit } = I;
    const top = outfit.top;
    if (!top || top === 'none') {
      return;
    }
    const col = outfit.topColor || '#e8412c';
    const T = rig.T;
    ctx.save();
    if (top === 'thobe' || top === 'dress') {
      // ثوب طويل: الحافة تتبع حركة القدمين
      ctx.save();
      const fx1 = Math.min(rig.legF.knee.x, rig.legB.knee.x, rig.legF.foot.x, rig.legB.foot.x);
      const fx2 = Math.max(rig.legF.knee.x, rig.legB.knee.x, rig.legF.foot.x, rig.legB.foot.x);
      const hemY = top === 'dress' ? Math.max(rig.legF.knee.y, rig.legB.knee.y) + 6 : Math.max(rig.legF.foot.y, rig.legB.foot.y) - 30;
      const sh = rig.shoulder;
      const sx = Math.sin(rig.lean), sy = -Math.cos(rig.lean);
      const px = Math.cos(rig.lean), py = Math.sin(rig.lean);
      const top1 = { x: sh.x - px * 26 + sx * 8, y: sh.y - py * 26 + sy * 8 };
      const top2 = { x: sh.x + px * 26 + sx * 8, y: sh.y + py * 26 + sy * 8 };
      const waist1 = { x: rig.hip.x - px * 28, y: rig.hip.y - py * 28 };
      const waist2 = { x: rig.hip.x + px * 28, y: rig.hip.y + py * 28 };
      ctx.beginPath();
      ctx.moveTo(top1.x, top1.y);
      ctx.quadraticCurveTo((top1.x + top2.x) / 2, (top1.y + top2.y) / 2 - 8, top2.x, top2.y);
      ctx.lineTo(waist2.x + 4, waist2.y);
      ctx.quadraticCurveTo(fx2 + 30, (waist2.y + hemY) / 2, fx2 + 26, hemY);
      ctx.quadraticCurveTo((fx1 + fx2) / 2, hemY + 10, fx1 - 26, hemY);
      ctx.quadraticCurveTo(fx1 - 30, (waist1.y + hemY) / 2, waist1.x - 4, waist1.y);
      ctx.closePath();
      inkFill(ctx, col, 5);
      if (top === 'thobe') {
        ctx.strokeStyle = shade(col, -0.18);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sh.x + px * 6, sh.y + py * 6 + 4);
        ctx.lineTo(sh.x + px * 6 - sx * 70, sh.y + py * 6 - sy * 70);
        ctx.stroke();
        ctx.fillStyle = shade(col, -0.25);
        for (let i = 0; i < 3; i++) {
          ellipse(ctx, sh.x + px * 10 - sx * (14 + i * 18), sh.y + py * 10 - sy * (14 + i * 18), 2.6, 2.6);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = shade(col, -0.2);
        ctx.fillRect(waist1.x - 6, waist1.y - 8, waist2.x - waist1.x + 12, 10);
      }
      ctx.restore();
      ctx.restore();
      return;
    }
    torsoFrame(ctx, rig);
    const top0 = -T + 4;
    const longCoat = top === 'labcoat';
    const bottom = longCoat ? 62 : 10;
    const wT = top === 'hoodie' ? 32 : 28, wB = top === 'hoodie' ? 33 : longCoat ? 38 : 27;
    ctx.beginPath();
    ctx.moveTo(-wT, top0 + 12);
    ctx.quadraticCurveTo(-wT, top0, -wT + 14, top0);
    ctx.lineTo(wT - 14, top0);
    ctx.quadraticCurveTo(wT, top0, wT, top0 + 12);
    ctx.lineTo(wB, bottom - 8);
    ctx.quadraticCurveTo(wB, bottom, wB - 10, bottom);
    ctx.lineTo(-wB + 10, bottom);
    ctx.quadraticCurveTo(-wB, bottom, -wB, bottom - 8);
    ctx.closePath();
    inkFill(ctx, col, 5);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    if (top === 'tshirt') {
      ctx.beginPath();
      ctx.arc(6, top0, 13, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else if (top === 'hoodie') {
      ctx.fillStyle = shade(col, -0.18);
      ctx.fillRect(-wB + 2, bottom - 12, wB * 2 - 4, 10);
      roundRect(ctx, -12, -46, 40, 26, 9);
      ctx.strokeStyle = shade(col, -0.35);
      ctx.lineWidth = 3.5;
      ctx.stroke();
      // أربطة القلنسوة
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2, top0 + 6);
      ctx.lineTo(0, top0 + 36);
      ctx.moveTo(16, top0 + 6);
      ctx.lineTo(18, top0 + 34);
      ctx.stroke();
    } else if (top === 'suit') {
      // قميص أبيض وربطة عنق
      ctx.beginPath();
      ctx.moveTo(-6, top0);
      ctx.lineTo(24, top0);
      ctx.lineTo(9, top0 + 46);
      ctx.closePath();
      inkFill(ctx, '#ffffff', 3);
      ctx.beginPath();
      ctx.moveTo(6, top0 + 6);
      ctx.lineTo(13, top0 + 6);
      ctx.lineTo(15, top0 + 40);
      ctx.lineTo(9.5, top0 + 48);
      ctx.lineTo(4, top0 + 40);
      ctx.closePath();
      inkFill(ctx, '#e8412c', 2.5);
      ctx.fillStyle = '#ffffff';
      ellipse(ctx, 22, -30, 2.5, 2.5);
      ctx.fill();
      ellipse(ctx, 22, -14, 2.5, 2.5);
      ctx.fill();
    } else if (top === 'hero') {
      ellipse(ctx, 8, -62, 20, 18);
      inkFill(ctx, '#ffd23f', 3.5);
      ctx.beginPath();
      ctx.moveTo(12, -76);
      ctx.lineTo(2, -60);
      ctx.lineTo(10, -60);
      ctx.lineTo(4, -47);
      ctx.lineTo(16, -64);
      ctx.lineTo(8, -64);
      ctx.closePath();
      inkFill(ctx, '#e8412c', 2);
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(-wB + 2, -8, wB * 2 - 4, 9);
    } else if (top === 'labcoat') {
      ctx.strokeStyle = shade(col, -0.25);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-4, top0 + 2);
      ctx.lineTo(10, top0 + 40);
      ctx.lineTo(22, top0 + 2);
      ctx.moveTo(10, top0 + 40);
      ctx.lineTo(10, bottom);
      ctx.stroke();
      roundRect(ctx, 14, -54, 14, 16, 3);
      ctx.stroke();
      ctx.strokeStyle = '#2b59c3';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(18, -58);
      ctx.lineTo(18, -46);
      ctx.stroke();
    } else if (top === 'chefcoat') {
      ctx.fillStyle = INK;
      for (let i = 0; i < 3; i++) {
        ellipse(ctx, 0, top0 + 22 + i * 24, 3, 3);
        ctx.fill();
        ellipse(ctx, 18, top0 + 22 + i * 24, 3, 3);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(-10, top0);
      ctx.quadraticCurveTo(8, top0 + 14, 26, top0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ===== خلف الرأس (القلنسوة) — داخل إحداثيات الرأس =====
  function drawHatBehind(I) {
    const { ctx, outfit } = I;
    if (outfit.top === 'hoodie' && (outfit.hat === 'none' || outfit.hat === 'headphones')) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-R * 0.75, R * 0.78);
      ctx.quadraticCurveTo(-R * 1.38, R * 0.4, -R * 1.12, -R * 0.4);
      ctx.quadraticCurveTo(-R * 0.9, -R * 0.95, -R * 0.2, -R * 0.98);
      ctx.lineTo(-R * 0.1, R * 0.5);
      ctx.closePath();
      inkFill(ctx, shade(outfit.topColor || '#e8412c', -0.12), 5);
      ctx.restore();
    }
    if (outfit.hat === 'ghutra') {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(R * 0.3, -R * 1.02);
      ctx.quadraticCurveTo(-R * 1.5, -R * 1.1, -R * 1.28, R * 0.6);
      ctx.quadraticCurveTo(-R * 1.25, R * 1.25, -R * 0.65, R * 1.4);
      ctx.lineTo(-R * 0.25, R * 0.4);
      ctx.closePath();
      inkFill(ctx, '#fbfbf6', 5);
      ctx.restore();
    }
  }

  // ===== القبعات — داخل إحداثيات الرأس =====
  function drawHat(I) {
    const { ctx, outfit, phys, time } = I;
    const hat = outfit.hat;
    if (!hat || hat === 'none') return;
    const col = outfit.hatColor || '#2b59c3';
    const bob = phys ? phys.hat.v : 0;
    ctx.save();
    ctx.lineJoin = 'round';
    if (hat === 'cap' || hat === 'capBack') {
      const d = hat === 'cap' ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(-R * 1.02, -R * 0.28);
      ctx.bezierCurveTo(-R * 1.05, -R * 1.25, R * 1.05, -R * 1.25, R * 1.02, -R * 0.28);
      ctx.quadraticCurveTo(0, -R * 0.42, -R * 1.02, -R * 0.28);
      ctx.closePath();
      inkFill(ctx, col, 5);
      // الحافة
      ctx.beginPath();
      ctx.moveTo(d * R * 0.6, -R * 0.36);
      ctx.quadraticCurveTo(d * R * 1.45, -R * 0.42, d * R * 1.62, -R * 0.2);
      ctx.quadraticCurveTo(d * R * 1.2, -R * 0.16, d * R * 0.55, -R * 0.24);
      ctx.closePath();
      inkFill(ctx, shade(col, -0.15), 4.5);
      ellipse(ctx, 0, -R * 1.0, 7, 4);
      inkFill(ctx, shade(col, 0.2), 3);
      if (col !== '#ffffff') {
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 ' + R * 0.5 + 'px "Baloo Bhaijaan 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.save();
        ctx.scale(d, 1);
        ctx.restore();
        ellipse(ctx, d * R * 0.25, -R * 0.68, R * 0.16, R * 0.14);
        ctx.fillStyle = '#ffd23f';
        ctx.fill();
      }
    } else if (hat === 'beanie') {
      ctx.beginPath();
      ctx.moveTo(-R * 1.03, -R * 0.3);
      ctx.bezierCurveTo(-R * 1.1, -R * 1.42, R * 1.1, -R * 1.42, R * 1.03, -R * 0.3);
      ctx.closePath();
      inkFill(ctx, col, 5);
      roundRect(ctx, -R * 1.08, -R * 0.5, R * 2.16, R * 0.3, 10);
      inkFill(ctx, shade(col, -0.2), 4.5);
      ellipse(ctx, 0, -R * 1.25 - 14 + bob * 18, 16, 15);
      inkFill(ctx, '#ffffff', 4.5);
    } else if (hat === 'nightcap') {
      // طاقية نوم طويلة يتدلّى طرفها للخلف وتتمايل مع الحركة
      const sw = bob * 22;
      const tipX = -R * 1.42 + sw, tipY = -R * 0.42 + Math.abs(sw) * 0.3;
      ctx.beginPath();
      ctx.moveTo(-R * 0.62, -R * 1.02);
      ctx.bezierCurveTo(-R * 0.4, -R * 1.85, R * 0.55, -R * 1.75, R * 0.4, -R * 1.08);
      ctx.bezierCurveTo(R * 0.1, -R * 1.5, -R * 0.75, -R * 1.45, tipX + 10, tipY - 8);
      ctx.lineTo(tipX - 4, tipY + 6);
      ctx.bezierCurveTo(-R * 1.1, -R * 1.2, -R * 0.85, -R * 1.0, -R * 0.62, -R * 1.02);
      ctx.closePath();
      inkFill(ctx, shade(col, -0.08), 5);
      ctx.beginPath();
      ctx.moveTo(-R * 1.03, -R * 0.3);
      ctx.bezierCurveTo(-R * 1.1, -R * 1.38, R * 1.1, -R * 1.38, R * 1.03, -R * 0.3);
      ctx.closePath();
      inkFill(ctx, col, 5);
      // نقاط النجوم على الطاقية
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      star(ctx, -R * 0.35, -R * 0.85, 9, 4, 5, 0.2);
      ctx.fill();
      star(ctx, R * 0.4, -R * 0.75, 7, 3, 5, 0.5);
      ctx.fill();
      roundRect(ctx, -R * 1.08, -R * 0.5, R * 2.16, R * 0.28, 12);
      inkFill(ctx, '#ffffff', 4.5);
      ellipse(ctx, tipX, tipY, 15, 15);
      inkFill(ctx, '#ffd23f', 4.5);
    } else if (hat === 'tophat') {
      ellipse(ctx, 0, -R * 0.78, R * 1.2, R * 0.22);
      inkFill(ctx, '#1d1a2e', 4);
      ctx.save();
      ctx.translate(0, bob * 10);
      roundRect(ctx, -R * 0.72, -R * 2.05, R * 1.44, R * 1.32, 6);
      inkFill(ctx, '#2a2740', 5);
      ctx.fillStyle = col;
      ctx.fillRect(-R * 0.72 + 3, -R * 1.02, R * 1.44 - 6, R * 0.2);
      ctx.restore();
    } else if (hat === 'crown') {
      ctx.save();
      ctx.translate(0, -R * 0.78 + bob * 8);
      ctx.beginPath();
      ctx.moveTo(-R * 0.75, 0);
      ctx.lineTo(-R * 0.8, -R * 0.62);
      ctx.lineTo(-R * 0.42, -R * 0.3);
      ctx.lineTo(0, -R * 0.78);
      ctx.lineTo(R * 0.42, -R * 0.3);
      ctx.lineTo(R * 0.8, -R * 0.62);
      ctx.lineTo(R * 0.75, 0);
      ctx.closePath();
      inkFill(ctx, '#ffc93c', 4.5);
      ctx.fillStyle = '#e8412c';
      ellipse(ctx, 0, -R * 0.2, 7, 7);
      ctx.fill();
      ctx.fillStyle = '#20b2aa';
      ellipse(ctx, -R * 0.45, -R * 0.14, 5, 5);
      ctx.fill();
      ellipse(ctx, R * 0.45, -R * 0.14, 5, 5);
      ctx.fill();
      ctx.restore();
    } else if (hat === 'chef') {
      ctx.save();
      ctx.translate(0, bob * 10);
      roundRect(ctx, -R * 0.82, -R * 1.18, R * 1.64, R * 0.48, 8);
      inkFill(ctx, '#ffffff', 4.5);
      ctx.beginPath();
      ctx.moveTo(-R * 0.8, -R * 1.12);
      ctx.bezierCurveTo(-R * 1.5, -R * 1.5, -R * 1.0, -R * 2.3, -R * 0.35, -R * 1.95);
      ctx.bezierCurveTo(-R * 0.2, -R * 2.55, R * 0.6, -R * 2.5, R * 0.55, -R * 1.95);
      ctx.bezierCurveTo(R * 1.25, -R * 2.2, R * 1.45, -R * 1.45, R * 0.8, -R * 1.12);
      ctx.closePath();
      inkFill(ctx, '#ffffff', 4.5);
      ctx.restore();
    } else if (hat === 'party') {
      ctx.save();
      ctx.translate(R * 0.1, -R * 0.82);
      ctx.rotate(0.18 + bob * 0.4);
      ctx.beginPath();
      ctx.moveTo(-R * 0.5, 0);
      ctx.lineTo(0, -R * 1.25);
      ctx.lineTo(R * 0.5, 0);
      ctx.closePath();
      ctx.save();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.clip();
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 9;
      for (let i = -3; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-R, i * 22);
        ctx.lineTo(R, i * 22 - 36);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ellipse(ctx, 0, -R * 1.25, 10, 10);
      inkFill(ctx, '#ffd23f', 4);
      ctx.restore();
    } else if (hat === 'cowboy') {
      ctx.save();
      ctx.translate(0, bob * 8);
      ctx.beginPath();
      ctx.moveTo(-R * 1.55, -R * 0.58);
      ctx.quadraticCurveTo(0, -R * 0.3, R * 1.55, -R * 0.58);
      ctx.quadraticCurveTo(R * 1.7, -R * 0.9, R * 1.3, -R * 0.82);
      ctx.quadraticCurveTo(0, -R * 0.62, -R * 1.3, -R * 0.82);
      ctx.quadraticCurveTo(-R * 1.7, -R * 0.9, -R * 1.55, -R * 0.58);
      ctx.closePath();
      inkFill(ctx, '#a0632f', 4.5);
      ctx.beginPath();
      ctx.moveTo(-R * 0.72, -R * 0.75);
      ctx.bezierCurveTo(-R * 0.8, -R * 1.7, -R * 0.2, -R * 1.5, 0, -R * 1.38);
      ctx.bezierCurveTo(R * 0.2, -R * 1.5, R * 0.8, -R * 1.7, R * 0.72, -R * 0.75);
      ctx.closePath();
      inkFill(ctx, '#b8743a', 4.5);
      ctx.fillStyle = INK;
      ctx.fillRect(-R * 0.72, -R * 0.95, R * 1.44, R * 0.14);
      ctx.restore();
    } else if (hat === 'ghutra') {
      // غطاء الرأس الأبيض + العقال الأسود
      ctx.beginPath();
      ctx.moveTo(R * 0.98, -R * 0.1);
      ctx.bezierCurveTo(R * 1.12, -R * 1.45, -R * 1.25, -R * 1.45, -R * 1.18, -R * 0.1);
      ctx.quadraticCurveTo(-R * 1.15, R * 0.5, -R * 0.75, R * 0.75);
      ctx.lineTo(-R * 0.5, R * 0.2);
      ctx.quadraticCurveTo(-R * 0.55, -R * 0.62, R * 0.98, -R * 0.1);
      ctx.closePath();
      inkFill(ctx, '#fbfbf6', 5);
      ctx.strokeStyle = 'rgba(29,26,46,.18)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-R * 0.6, -R * 0.75);
      ctx.quadraticCurveTo(-R * 0.95, -R * 0.2, -R * 0.85, R * 0.4);
      ctx.stroke();
      ctx.lineWidth = 7;
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.ellipse(-R * 0.08, -R * 0.78, R * 1.0, R * 0.2, -0.08, Math.PI * 0.95, Math.PI * 2.05);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-R * 0.08, -R * 0.62, R * 1.03, R * 0.2, -0.08, Math.PI * 0.95, Math.PI * 2.05);
      ctx.stroke();
    } else if (hat === 'headphones') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-R * 0.12, -R * 0.05, R * 1.08, Math.PI * 1.08, Math.PI * 1.95);
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 7;
      ctx.stroke();
      roundRect(ctx, -R * 0.52, -R * 0.32, R * 0.48, R * 0.66, 14);
      inkFill(ctx, col, 5);
      ellipse(ctx, -R * 0.28, 0, R * 0.12, R * 0.18);
      ctx.fillStyle = shade(col, -0.3);
      ctx.fill();
    } else if (hat === 'wizard') {
      ctx.save();
      ctx.translate(0, bob * 8);
      ellipse(ctx, 0, -R * 0.78, R * 1.35, R * 0.22);
      inkFill(ctx, col, 4.5);
      ctx.beginPath();
      ctx.moveTo(-R * 0.82, -R * 0.8);
      ctx.quadraticCurveTo(-R * 0.4, -R * 1.8, -R * 0.1, -R * 2.3);
      ctx.quadraticCurveTo(R * 0.6, -R * 2.6, R * 1.15, -R * 2.2 + Math.sin(time * 3) * 6);
      ctx.quadraticCurveTo(R * 0.4, -R * 2.0, R * 0.82, -R * 0.8);
      ctx.closePath();
      inkFill(ctx, col, 4.5);
      ctx.fillStyle = '#ffd23f';
      star(ctx, -R * 0.15, -R * 1.35, 11, 5, 5, 0.3);
      ctx.fill();
      star(ctx, R * 0.35, -R * 1.0, 7, 3, 5, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // ===== النظارات — داخل إحداثيات الرأس =====
  function drawGlasses(I) {
    const { ctx, outfit } = I;
    const g = outfit.glasses;
    if (!g || g === 'none') return;
    const fx = R * 0.17, ey = -R * 0.04;
    const e1 = fx - R * 0.29, e2 = fx + R * 0.3;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    if (g === 'round') {
      ctx.lineWidth = 4.5;
      ctx.fillStyle = 'rgba(200,230,255,.25)';
      for (const ex of [e1, e2]) {
        ellipse(ctx, ex, ey, R * 0.25, R * 0.25);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(e1 + R * 0.25, ey - 2);
      ctx.quadraticCurveTo(fx, ey - 10, e2 - R * 0.25, ey - 2);
      ctx.moveTo(e1 - R * 0.25, ey);
      ctx.lineTo(-R * 0.72, ey - 6);
      ctx.stroke();
    } else if (g === 'thick') {
      ctx.lineWidth = 8;
      for (const ex of [e1, e2]) {
        roundRect(ctx, ex - R * 0.26, ey - R * 0.21, R * 0.52, R * 0.42, 9);
        ctx.fillStyle = 'rgba(200,230,255,.22)';
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(e1 + R * 0.26, ey - 4);
      ctx.lineTo(e2 - R * 0.26, ey - 4);
      ctx.moveTo(e1 - R * 0.26, ey - 4);
      ctx.lineTo(-R * 0.72, ey - 8);
      ctx.stroke();
    } else if (g === 'sun') {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(e1 - R * 0.3, ey - R * 0.2);
      ctx.lineTo(e2 + R * 0.32, ey - R * 0.2);
      ctx.stroke();
      for (const ex of [e1, e2]) {
        ctx.beginPath();
        ctx.moveTo(ex - R * 0.28, ey - R * 0.2);
        ctx.lineTo(ex + R * 0.28, ey - R * 0.2);
        ctx.quadraticCurveTo(ex + R * 0.28, ey + R * 0.3, ex, ey + R * 0.26);
        ctx.quadraticCurveTo(ex - R * 0.28, ey + R * 0.24, ex - R * 0.28, ey - R * 0.2);
        ctx.closePath();
        ctx.fillStyle = '#15131f';
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.6)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(ex - R * 0.12, ey - R * 0.08);
        ctx.lineTo(ex + R * 0.05, ey - R * 0.15);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
      }
      ctx.beginPath();
      ctx.moveTo(e1 - R * 0.3, ey - R * 0.18);
      ctx.lineTo(-R * 0.75, ey - R * 0.22);
      ctx.stroke();
    } else if (g === 'd3') {
      ctx.lineWidth = 5;
      roundRect(ctx, e1 - R * 0.32, ey - R * 0.22, (e2 - e1) + R * 0.64, R * 0.44, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(232,40,40,.85)';
      roundRect(ctx, e1 - R * 0.24, ey - R * 0.15, R * 0.48, R * 0.3, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(32,178,220,.85)';
      roundRect(ctx, e2 - R * 0.24, ey - R * 0.15, R * 0.48, R * 0.3, 4);
      ctx.fill();
    } else if (g === 'monocle') {
      ctx.lineWidth = 4.5;
      ellipse(ctx, e2, ey, R * 0.27, R * 0.27);
      ctx.fillStyle = 'rgba(200,230,255,.25)';
      ctx.fill();
      ctx.strokeStyle = '#c9a227';
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(e2 + R * 0.1, ey + R * 0.26);
      ctx.quadraticCurveTo(e2 + R * 0.3, ey + R * 0.9, e2 - R * 0.1, ey + R * 1.25);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ===== إكسسوارات الوجه =====
  function drawFaceAcc(I) {
    const { ctx, outfit, face } = I;
    const fa = outfit.face;
    if (!fa || fa === 'none') return;
    const fx = R * 0.17;
    const mx = fx * 1.15 + (face ? face.mouthSide : 0) * R * 0.1;
    const my = R * 0.31;
    ctx.save();
    ctx.lineJoin = 'round';
    if (fa === 'mustache' || fa === 'curly') {
      const col = I.def.hairColor === '#ffffff' ? '#ddd' : shade(I.def.hairColor || '#5a3a1a', -0.35);
      ctx.beginPath();
      ctx.moveTo(mx, my - 4);
      if (fa === 'curly') {
        ctx.bezierCurveTo(mx + 14, my - 12, mx + 30, my - 4, mx + 36, my - 14);
        ctx.bezierCurveTo(mx + 46, my - 26, mx + 34, my - 34, mx + 30, my - 24);
        ctx.bezierCurveTo(mx + 36, my + 2, mx + 12, my + 8, mx, my + 3);
        ctx.bezierCurveTo(mx - 12, my + 8, mx - 36, my + 2, mx - 30, my - 24);
        ctx.bezierCurveTo(mx - 34, my - 34, mx - 46, my - 26, mx - 36, my - 14);
        ctx.bezierCurveTo(mx - 30, my - 4, mx - 14, my - 12, mx, my - 4);
      } else {
        ctx.quadraticCurveTo(mx + 18, my - 14, mx + 30, my + 2);
        ctx.quadraticCurveTo(mx + 14, my + 6, mx, my + 3);
        ctx.quadraticCurveTo(mx - 14, my + 6, mx - 30, my + 2);
        ctx.quadraticCurveTo(mx - 18, my - 14, mx, my - 4);
      }
      ctx.closePath();
      inkFill(ctx, col, 3.5);
    } else if (fa === 'beard') {
      const col = '#f2f2f2';
      ctx.beginPath();
      ctx.moveTo(-R * 0.55, R * 0.2);
      ctx.quadraticCurveTo(-R * 0.5, R * 0.95, fx, R * 1.55);
      ctx.quadraticCurveTo(R * 0.95, R * 0.95, R * 0.9, R * 0.2);
      ctx.quadraticCurveTo(R * 0.7, R * 0.75, mx + 20, R * 0.68);
      ctx.quadraticCurveTo(mx, R * 0.85, mx - 22, R * 0.66);
      ctx.quadraticCurveTo(-R * 0.3, R * 0.7, -R * 0.55, R * 0.2);
      ctx.closePath();
      inkFill(ctx, col, 4);
    } else if (fa === 'eyebags') {
      // هالات التعب تحت العينين
      const ey = -R * 0.04, eh = R * 0.27;
      const lift = face && face.eyeOpen > 1.1 ? eh * 0.3 : 0;
      const bags = [[fx - R * 0.29, R * 0.2], [fx + R * 0.3, R * 0.22]];
      for (const b of bags) {
        const y = ey + eh * 0.95 + lift;
        ctx.beginPath();
        ctx.moveTo(b[0] - b[1], y - 4);
        ctx.quadraticCurveTo(b[0], y + 22, b[0] + b[1], y - 4);
        ctx.quadraticCurveTo(b[0], y + 9, b[0] - b[1], y - 4);
        ctx.closePath();
        ctx.fillStyle = 'rgba(94,70,140,.55)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(70,50,110,.7)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b[0] - b[1] * 0.8, y + 2);
        ctx.quadraticCurveTo(b[0], y + 20, b[0] + b[1] * 0.8, y + 2);
        ctx.stroke();
      }
    } else if (fa === 'bandage') {
      ctx.save();
      ctx.translate(R * 0.55, -R * 0.55);
      ctx.rotate(0.5);
      roundRect(ctx, -18, -7, 36, 14, 6);
      inkFill(ctx, '#f5c99b', 3);
      ctx.restore();
      ctx.save();
      ctx.translate(R * 0.55, -R * 0.55);
      ctx.rotate(-0.6);
      roundRect(ctx, -18, -7, 36, 14, 6);
      inkFill(ctx, '#f5c99b', 3);
      ctx.restore();
    }
    ctx.restore();
  }

  // ===== إضافات أمام الجسم =====
  function drawExtraFront(I) {
    const { ctx, rig, outfit, phys } = I;
    const ex = outfit.extra;
    if (!ex || ex === 'none' || ex === 'cape') {
      if (ex === 'cape') {
        // مشبك العباءة
        ctx.save();
        torsoFrame(ctx, rig);
        ellipse(ctx, 6, -rig.T + 10, 8, 8);
        inkFill(ctx, '#ffd23f', 3.5);
        ctx.restore();
      }
      return;
    }
    const col = outfit.extraColor || '#e8412c';
    ctx.save();
    torsoFrame(ctx, rig);
    if (ex === 'scarf') {
      const a = phys ? phys.scarf.v : 0.3;
      ctx.save();
      ctx.translate(-6, -rig.T + 6);
      ctx.rotate(a + 0.6);
      roundRect(ctx, -9, 0, 18, 62, 8);
      inkFill(ctx, shade(col, -0.1), 4);
      ctx.restore();
      roundRect(ctx, -28, -rig.T - 6, 56, 20, 10);
      inkFill(ctx, col, 4.5);
    } else if (ex === 'backpack') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, -rig.T + 8);
      ctx.quadraticCurveTo(14, -rig.T + 40, 2, -rig.T + 80);
      ctx.stroke();
      ctx.strokeStyle = shade(col, -0.2);
      ctx.lineWidth = 6;
      ctx.stroke();
    } else if (ex === 'bowtie') {
      ctx.translate(8, -rig.T + 6);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-18, -11);
      ctx.lineTo(-18, 11);
      ctx.closePath();
      ctx.moveTo(0, 0);
      ctx.lineTo(18, -11);
      ctx.lineTo(18, 11);
      ctx.closePath();
      inkFill(ctx, col, 4);
      ellipse(ctx, 0, 0, 6, 6);
      inkFill(ctx, shade(col, -0.25), 3);
    } else if (ex === 'medal') {
      ctx.strokeStyle = col;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-14, -rig.T + 4);
      ctx.lineTo(8, -rig.T + 46);
      ctx.lineTo(26, -rig.T + 4);
      ctx.stroke();
      ellipse(ctx, 8, -rig.T + 54, 13, 13);
      inkFill(ctx, '#ffc93c', 4);
      ctx.fillStyle = '#fff3';
      star(ctx, 8, -rig.T + 54, 7, 3, 5, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  // ===== الأدوات في اليد =====
  function drawProp(I, arm) {
    const { ctx, outfit, phys, time, st } = I;
    const prop = outfit.prop;
    if (!prop || prop === 'none') return;
    const h = arm.h;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const alongArm = () => ctx.rotate(-arm.angle);
    if (prop === 'mic') {
      alongArm();
      roundRect(ctx, -6, -16, 12, 46, 5);
      inkFill(ctx, '#2a2740', 4);
      ellipse(ctx, 0, 40, 15, 15);
      inkFill(ctx, '#b8bcc8', 4);
      ctx.strokeStyle = 'rgba(29,26,46,.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, 36);
      ctx.lineTo(10, 46);
      ctx.moveTo(-10, 46);
      ctx.lineTo(10, 36);
      ctx.stroke();
      roundRect(ctx, -8, 22, 16, 8, 3);
      inkFill(ctx, '#e8412c', 3);
    } else if (prop === 'phone') {
      roundRect(ctx, -2, -50, 30, 52, 7);
      inkFill(ctx, '#2a2740', 4);
      roundRect(ctx, 3, -44, 20, 36, 3);
      ctx.fillStyle = '#4cc9f0';
      ctx.fill();
      ctx.fillStyle = '#e8412c';
      ctx.beginPath();
      ctx.moveTo(10, -30);
      ctx.lineTo(18, -26);
      ctx.lineTo(10, -22);
      ctx.closePath();
      ctx.fill();
    } else if (prop === 'pan') {
      alongArm();
      roundRect(ctx, -5, -10, 10, 50, 4);
      inkFill(ctx, '#7a4a24', 4);
      ellipse(ctx, 0, 76, 38, 36);
      inkFill(ctx, '#3b3a46', 5);
      ellipse(ctx, 0, 76, 28, 26);
      ctx.fillStyle = '#55546a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 76, 20, 3.6, 4.6);
      ctx.stroke();
    } else if (prop === 'spatula') {
      alongArm();
      roundRect(ctx, -4, -10, 8, 56, 4);
      inkFill(ctx, '#7a4a24', 3.5);
      roundRect(ctx, -14, 44, 28, 34, 6);
      inkFill(ctx, '#c9ced8', 4);
    } else if (prop === 'cup') {
      roundRect(ctx, -4, -36, 34, 38, 6);
      inkFill(ctx, '#ffffff', 4);
      ctx.fillStyle = '#e8412c';
      ctx.fillRect(-1, -24, 28, 8);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(32, -18, 9, -1.3, 1.3);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(120,120,140,.6)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 2; i++) {
        const o = Math.sin(time * 3 + i * 2) * 4;
        ctx.beginPath();
        ctx.moveTo(6 + i * 12, -42);
        ctx.quadraticCurveTo(12 + i * 12 + o, -52, 6 + i * 12, -62);
        ctx.stroke();
      }
    } else if (prop === 'sign') {
      // اللوحة تبقى دائماً فوق الرأس حتى لا تغطي الوجه مهما كانت وضعية اليد
      let top = -175;
      if (I.rig && I.rig.head) top = Math.max(-420, Math.min(top, I.rig.head.y - R - 80 - h.y));
      roundRect(ctx, -5, top + 25, 10, -top - 15, 4);
      inkFill(ctx, '#a0632f', 4);
      ctx.save();
      ctx.translate(0, top);
      ctx.rotate(Math.sin(time * 2) * 0.04);
      roundRect(ctx, -95, -45, 190, 90, 14);
      inkFill(ctx, '#ffd23f', 5);
      // نعكس النص حتى يُقرأ صحيحاً مهما كان اتجاه الشخصية
      if (I.vis && I.vis < 0) ctx.scale(-1, 1);
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const txt = outfit.signText || 'اشترك!';
      let fs = 46;
      ctx.font = '800 ' + fs + 'px "Baloo Bhaijaan 2", "Cairo", sans-serif';
      const w = ctx.measureText(txt).width;
      if (w > 170) {
        fs = Math.max(16, (fs * 170) / w);
        ctx.font = '800 ' + fs + 'px "Baloo Bhaijaan 2", "Cairo", sans-serif';
      }
      ctx.direction = 'rtl';
      ctx.fillText(txt, 0, 4);
      ctx.restore();
    } else if (prop === 'balloon') {
      const a = phys ? phys.balloon.v : 0;
      const L = 150;
      const bx = Math.sin(a) * L, by = -Math.cos(a) * L;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(bx * 0.4 + 10, by * 0.5, bx, by);
      ctx.stroke();
      ctx.save();
      ctx.translate(bx, by - 40);
      ctx.rotate(a * 0.6);
      ellipse(ctx, 0, 0, 34, 42);
      inkFill(ctx, outfit.extraColor && outfit.extra === 'none' ? outfit.extraColor : '#ff4fa3', 4.5);
      ctx.beginPath();
      ctx.moveTo(-6, 44);
      ctx.lineTo(6, 44);
      ctx.lineTo(0, 37);
      ctx.closePath();
      inkFill(ctx, '#ff4fa3', 3);
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      ellipse(ctx, -12, -16, 7, 12, 0.4);
      ctx.fill();
      ctx.restore();
    } else if (prop === 'book') {
      ctx.save();
      ctx.translate(14, -24);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-24, -10, -46, -2);
      ctx.lineTo(-46, 46);
      ctx.quadraticCurveTo(-24, 38, 0, 48);
      ctx.quadraticCurveTo(24, 38, 46, 46);
      ctx.lineTo(46, -2);
      ctx.quadraticCurveTo(24, -10, 0, 0);
      ctx.closePath();
      inkFill(ctx, '#ffffff', 4);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 48);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(29,26,46,.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-38, 10 + i * 10);
        ctx.lineTo(-8, 12 + i * 10);
        ctx.moveTo(8, 12 + i * 10);
        ctx.lineTo(38, 10 + i * 10);
        ctx.stroke();
      }
      ctx.restore();
    } else if (prop === 'wand') {
      alongArm();
      roundRect(ctx, -4, -10, 8, 70, 4);
      inkFill(ctx, '#2a2740', 3.5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, 50, 6, 10);
      ctx.save();
      ctx.translate(0, 74);
      ctx.rotate(time * 2);
      star(ctx, 0, 0, 18, 8, 5, 0);
      inkFill(ctx, '#ffd23f', 3.5);
      ctx.restore();
      for (let i = 0; i < 3; i++) {
        const tt = (time * 1.5 + i / 3) % 1;
        ctx.globalAlpha = 1 - tt;
        ctx.fillStyle = '#ffd23f';
        star(ctx, Math.sin(i * 2.1 + time) * 26, 74 + tt * 40, 6 * (1 - tt) + 2, 2, 4, 0);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (prop === 'pillow') {
      ctx.save();
      ctx.translate(14, -30);
      ctx.rotate(-0.12 + Math.sin(time * 1.6) * 0.03);
      ctx.beginPath();
      ctx.moveTo(-44, -20);
      ctx.quadraticCurveTo(0, -30, 44, -20);
      ctx.quadraticCurveTo(54, 0, 44, 22);
      ctx.quadraticCurveTo(0, 32, -44, 22);
      ctx.quadraticCurveTo(-54, 0, -44, -20);
      ctx.closePath();
      inkFill(ctx, '#f4f6ff', 4.5);
      ctx.strokeStyle = 'rgba(91,127,224,.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-30, -8);
      ctx.quadraticCurveTo(0, -2, 30, -8);
      ctx.moveTo(-30, 10);
      ctx.quadraticCurveTo(0, 16, 30, 10);
      ctx.stroke();
      ctx.restore();
    } else if (prop === 'bottle') {
      // قارورة ماء شفافة يتمايل الماء داخلها
      ctx.save();
      ctx.translate(12, -40);
      roundRect(ctx, -16, -38, 32, 76, 12);
      inkFill(ctx, 'rgba(210,240,255,.9)', 4);
      ctx.save();
      roundRect(ctx, -16, -38, 32, 76, 12);
      ctx.clip();
      const lvl = outfit.bottleLevel === undefined ? -6 : outfit.bottleLevel;
      const wob = Math.sin(time * 3) * 3;
      ctx.fillStyle = 'rgba(76,201,240,.85)';
      ctx.beginPath();
      ctx.moveTo(-20, lvl + wob);
      ctx.lineTo(20, lvl - wob);
      ctx.lineTo(20, 40);
      ctx.lineTo(-20, 40);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      roundRect(ctx, -10, -52, 20, 16, 4);
      inkFill(ctx, '#2b59c3', 3.5);
      roundRect(ctx, -16, -8, 32, 18, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.fillStyle = '#2b59c3';
      ctx.fillRect(-10, -1, 20, 4);
      ctx.restore();
    } else if (prop === 'egg') {
      ellipse(ctx, 8, -18, 17, 22);
      inkFill(ctx, '#fffdf0', 4);
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ellipse(ctx, 2, -26, 4, 6, 0.3);
      ctx.fill();
    }
    ctx.restore();
  }
  function drawPropFront() { /* محجوز للأدوات التي تظهر فوق اليد */ }

  KS.outfits = {
    CATALOG, CATEGORY_NAMES, PRESETS, COLORS, applyPreset,
    drawBehind, drawSleeve, drawPants, drawShoe, drawTop, drawHatBehind, drawHat, drawGlasses,
    drawFaceAcc, drawExtraFront, drawProp, drawPropFront,
  };
})();
