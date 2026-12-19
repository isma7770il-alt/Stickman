/* شخصية الستيك مان: الهيكل العظمي، الوجه المعبّر، المشاعر، الفيزياء الثانوية والرسم */
(() => {
  const KS = (window.KS = window.KS || {});
  const { clamp, lerp, Spring, ellipse, noise1, hash } = KS.util;

  const INK = '#1d1a2e';
  const R = 58; // نصف قطر الرأس
  const TORSO = 114, NECK = 12, UPPER = 60, FORE = 58, THIGH = 70, SHIN = 70;
  const STAND_HIP = -134;

  // ===== الشخصيات الافتراضية =====
  const DEFAULT_CHARACTERS = [
    {
      id: 'c1', name: 'خطّوط', scale: 1, head: 'round', hair: 'curl', hairColor: '#ff7b1c',
      skin: '#fffaf0', cheek: '#ff8fa3', pitch: 190, capColor: '#ffc21c',
      outfit: { hat: 'none', hatColor: '#2b59c3', top: 'none', topColor: '#e8412c', glasses: 'none', shoes: 'sneakers', shoeColor: '#ff7b1c', prop: 'none', face: 'none', extra: 'none', signText: 'اشترك!' },
    },
    {
      id: 'c2', name: 'بندق', scale: 0.86, head: 'wide', hair: 'spikes', hairColor: '#8a5a2b',
      skin: '#f3d3b0', cheek: '#ff9a8a', pitch: 285, capColor: '#7cf07c',
      outfit: { hat: 'none', hatColor: '#3aa655', top: 'tshirt', topColor: '#3aa655', glasses: 'round', shoes: 'sneakers', shoeColor: '#7b4fd6', prop: 'none', face: 'none', extra: 'none', signText: 'اشترك!' },
    },
  ];

  // ===== المشاعر: وضعية الجسم + تعابير الوجه =====
  const FACE_BASE = {
    eyeOpen: 1, eyeShape: 'normal', pupil: 1, lookX: 0.25, lookY: 0, lid: 0, lidAngle: 0,
    browY: 0, browAngle: 0, browAsym: 0, mouthOpen: 0, mouthWidth: 0.6, smile: 0.35,
    teeth: 0, mouthSide: 0, wobble: 0, blush: 0.25, tint: 0,
  };
  const POSE_BASE = {
    lean: 0.02, headTilt: 0, aF: 0.2, eF: 0.28, aB: -0.2, eB: 0.22, crouch: 0,
  };

  const EMOTIONS = {
    neutral: { face: {}, pose: {}, gesture: 1, bounce: 0.4 },
    happy: {
      face: { smile: 0.95, mouthWidth: 0.8, blush: 0.55, eyeOpen: 1.05, browY: -0.4 },
      pose: { aF: 0.55, eF: 0.55, aB: -0.55, eB: 0.5, lean: -0.03 }, gesture: 1, bounce: 1.2,
    },
    sad: {
      face: { smile: -0.75, browAngle: -0.9, browY: -0.2, lid: 0.25, lidAngle: -0.6, lookY: 0.6, lookX: 0, mouthWidth: 0.45, blush: 0.1 },
      pose: { lean: 0.22, headTilt: 0.35, aF: 0.04, eF: 0.05, aB: -0.04, eB: 0.05, crouch: 0.08 }, gesture: 0.35, bounce: 0.1,
    },
    angry: {
      face: { smile: -0.55, browAngle: 1, browY: 0.45, lidAngle: 0.7, lid: 0.18, teeth: 1, mouthWidth: 0.75, tint: 0.65, pupil: 0.8 },
      pose: { lean: 0.16, headTilt: 0.12, aF: 1.65, eF: 0.9, aB: -0.35, eB: 0.75, crouch: 0.12 }, gesture: 0.8, bounce: 0.2, shake: 1.2,
    },
    shocked: {
      face: { eyeOpen: 1.35, pupil: 0.55, browY: -1, mouthOpen: 0.75, mouthWidth: 0.42, smile: 0, blush: 0.05, lookX: 0 },
      pose: { lean: -0.14, headTilt: -0.12, aF: 2.55, eF: -0.45, aB: -2.55, eB: 0.45, crouch: 0 }, gesture: 0.3, bounce: 0,
    },
    thinking: {
      face: { lookX: 0.55, lookY: -0.8, browAsym: 1, smile: -0.05, mouthSide: 0.6, mouthWidth: 0.42 },
      pose: { headTilt: -0.16, aF: 1.1, eF: 2.2, aB: -0.12, eB: 0.2 }, gesture: 0, bounce: 0.2, prop: 'question',
    },
    laughing: {
      face: { eyeShape: 'happy', mouthOpen: 0.85, mouthWidth: 0.9, smile: 1, blush: 0.85, browY: -0.5, teeth: 0.6 },
      pose: { lean: -0.24, headTilt: -0.3, aF: -0.2, eF: 1.5, aB: -0.5, eB: 1.65 }, gesture: 0, bounce: 0, laugh: 1,
    },
    scared: {
      face: { eyeOpen: 1.25, pupil: 0.6, browAngle: -0.9, browY: -0.6, wobble: 1, mouthWidth: 0.6, smile: -0.3, mouthOpen: 0.12, blush: 0, lookX: -0.3 },
      pose: { lean: -0.06, aF: 0.6, eF: 2.0, aB: 0.4, eB: 2.15, crouch: 0.28 }, gesture: 0, bounce: 0, shiver: 1,
    },
    sly: {
      face: { lid: 0.42, browAsym: 1, browAngle: 0.35, smile: 0.7, mouthSide: 0.8, mouthWidth: 0.55, lookX: 0.6 },
      pose: { lean: 0.1, headTilt: 0.12, aF: 0.55, eF: 1.55, aB: 0.75, eB: 1.35 }, gesture: 0.2, bounce: 0.2, rub: 1,
    },
    embarrassed: {
      face: { blush: 1, smile: 0.55, mouthWidth: 0.55, browAngle: -0.5, lookX: -0.5, lookY: 0.4, eyeShape: 'happy' },
      pose: { headTilt: 0.1, aF: 0.15, eF: 0.5, aB: 3.4, eB: 0.69 }, gesture: 0, bounce: 0.3, sweat: 1,
    },
    excited: {
      face: { eyeShape: 'star', smile: 1, mouthOpen: 0.45, mouthWidth: 0.85, blush: 0.7, browY: -0.8 },
      pose: { aF: 2.2, eF: 1.0, aB: -2.2, eB: -1.0 }, gesture: 0, bounce: 2.2, pump: 1,
    },
    dizzy: {
      face: { eyeShape: 'spiral', mouthOpen: 0.2, mouthWidth: 0.55, smile: -0.2, wobble: 0.6, blush: 0.2 },
      pose: { aF: 0.35, eF: 0.1, aB: -0.4, eB: 0.1, crouch: 0.15 }, gesture: 0, bounce: 0, wobbleBody: 1,
    },
  };

  // أشكال الفم أثناء الكلام
  const VISEMES = {
    rest: { mouthOpen: 0, mouthWidth: 0.55 },
    closed: { mouthOpen: 0, mouthWidth: 0.5 },
    mid: { mouthOpen: 0.38, mouthWidth: 0.62 },
    open: { mouthOpen: 0.82, mouthWidth: 0.7 },
    wide: { mouthOpen: 0.4, mouthWidth: 1.0, teeth: 1 },
    o: { mouthOpen: 0.66, mouthWidth: 0.36 },
  };

  const SPRING_KEYS = {
    lean: [150, 0.6], headTilt: [190, 0.5], aF: [210, 0.42], eF: [230, 0.45], aB: [210, 0.42], eB: [230, 0.45],
  };
  const FACE_KEYS = ['eyeOpen', 'pupil', 'lookX', 'lookY', 'lid', 'lidAngle', 'browY', 'browAngle', 'browAsym',
    'mouthOpen', 'mouthWidth', 'smile', 'teeth', 'mouthSide', 'wobble', 'blush', 'tint'];

  // ===== حساب المفاصل =====
  function solveLeg(hip, foot) {
    const dx = foot.x - hip.x, dy = foot.y - hip.y;
    let d = Math.hypot(dx, dy);
    d = clamp(d, 8, THIGH + SHIN - 0.5);
    const base = Math.atan2(dy, dx);
    const off = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1));
    // الركبة تنثني للأمام دائماً
    const k1 = { x: hip.x + Math.cos(base - off) * THIGH, y: hip.y + Math.sin(base - off) * THIGH };
    const k2 = { x: hip.x + Math.cos(base + off) * THIGH, y: hip.y + Math.sin(base + off) * THIGH };
    const knee = k1.x > k2.x ? k1 : k2;
    const ang = Math.atan2(dy, dx);
    const end = { x: hip.x + Math.cos(ang) * Math.min(Math.hypot(dx, dy), THIGH + SHIN - 0.5), y: hip.y + Math.sin(ang) * Math.min(Math.hypot(dx, dy), THIGH + SHIN - 0.5) };
    return { hip, knee, foot: end, footAngle: foot.angle || 0 };
  }

  function legFK(hip, a, k) {
    const knee = { x: hip.x + Math.sin(a) * THIGH, y: hip.y + Math.cos(a) * THIGH };
    const sa = a - k;
    const foot = { x: knee.x + Math.sin(sa) * SHIN, y: knee.y + Math.cos(sa) * SHIN };
    return { hip, knee, foot, footAngle: -sa * 0.6 };
  }

  function computeRig(p) {
    const T = TORSO * (p.breath || 1);
    const hip = { x: p.hipX || 0, y: STAND_HIP * (1 - 0.42 * (p.crouch || 0)) + (p.hipDY || 0) };
    const sx = Math.sin(p.lean), sy = -Math.cos(p.lean);
    const neck = { x: hip.x + sx * T, y: hip.y + sy * T };
    const shoulder = { x: hip.x + sx * (T - 14), y: hip.y + sy * (T - 14) };
    const ha = p.lean + p.headTilt * 0.35;
    const head = {
      x: neck.x + Math.sin(ha) * (NECK + R * 0.92),
      y: neck.y - Math.cos(ha) * (NECK + R * 0.92),
      rot: p.lean + p.headTilt, r: R,
    };
    const arm = (a, e) => {
      const A = a + p.lean;
      const elbow = { x: shoulder.x + Math.sin(A) * UPPER, y: shoulder.y + Math.cos(A) * UPPER };
      const F = A + e;
      const hand = { x: elbow.x + Math.sin(F) * FORE, y: elbow.y + Math.cos(F) * FORE };
      return { s: shoulder, e: elbow, h: hand, angle: F };
    };
    const armF = arm(p.aF, p.eF), armB = arm(p.aB, p.eB);
    let legF, legB;
    if (p.legsFK) {
      legF = legFK(hip, p.lF, p.kF);
      legB = legFK(hip, p.lB, p.kB);
    } else {
      legF = solveLeg(hip, p.footF || { x: 16, y: 0 });
      legB = solveLeg(hip, p.footB || { x: -14, y: 0 });
    }
    return { hip, neck, shoulder, head, armF, armB, legF, legB, lean: p.lean, T };
  }

  // ===== أدوات الرسم =====
  function limb(ctx, a, b, c, width, color) {
    ctx.strokeStyle = color || INK;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    // منحنى مطاطي يمر عبر المفصل (أسلوب الرسوم الكلاسيكية)
    const qx = 2 * b.x - (a.x + c.x) / 2, qy = 2 * b.y - (a.y + c.y) / 2;
    ctx.quadraticCurveTo(qx, qy, c.x, c.y);
    ctx.stroke();
  }

  function glove(ctx, h, r, angle) {
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(-angle + Math.PI / 2);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ellipse(ctx, 0, 0, r * 1.05, r);
    ctx.fill();
    ctx.stroke();
    // الإبهام
    ellipse(ctx, r * 0.35, -r * 0.85, r * 0.42, r * 0.36);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawEye(ctx, x, y, w, h, f, isFront, t, def) {
    const shape = f.eyeShape;
    ctx.lineCap = 'round';
    if (shape === 'happy') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.9, y + h * 0.25);
      ctx.quadraticCurveTo(x, y - h * 0.95, x + w * 0.9, y + h * 0.25);
      ctx.stroke();
      return;
    }
    if (shape === 'closed') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.9, y);
      ctx.quadraticCurveTo(x, y + h * 0.45, x + w * 0.9, y);
      ctx.stroke();
      return;
    }
    if (shape === 'spiral') {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ellipse(ctx, x, y, w, h);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      const rot = t * (isFront ? 7 : -7);
      for (let i = 0; i <= 40; i++) {
        const a = rot + i * 0.42, rr = (i / 40) * w * 0.85;
        const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * (h / w);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      return;
    }
    if (shape === 'x') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.7, y - h * 0.5);
      ctx.lineTo(x + w * 0.7, y + h * 0.5);
      ctx.moveTo(x + w * 0.7, y - h * 0.5);
      ctx.lineTo(x - w * 0.7, y + h * 0.5);
      ctx.stroke();
      return;
    }
    const open = clamp(f.eyeOpen, 0, 1.5);
    const eh = h * Math.max(0.08, open);
    // بياض العين
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ellipse(ctx, x, y, w, eh);
    ctx.fill();
    if (open > 0.15) {
      ctx.save();
      ellipse(ctx, x, y, w, eh);
      ctx.clip();
      const px = x + f.lookX * w * 0.42, py = y + f.lookY * eh * 0.38;
      const pr = w * 0.62 * f.pupil;
      if (shape === 'star') {
        ctx.fillStyle = INK;
        ellipse(ctx, px, py, pr * 1.05, pr * 1.05);
        ctx.fill();
        ctx.fillStyle = '#ffd23f';
        KS.util.star(ctx, px, py, pr * 0.95, pr * 0.4, 5, t * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = INK;
        ellipse(ctx, px, py, pr, pr * 1.08);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ellipse(ctx, px + pr * 0.35, py - pr * 0.4, pr * 0.32, pr * 0.32);
        ctx.fill();
        ellipse(ctx, px - pr * 0.3, py + pr * 0.35, pr * 0.14, pr * 0.14);
        ctx.fill();
      }
      // الجفن العلوي (للغضب/المكر/الحزن)
      const lid = clamp(f.lid, 0, 1);
      if (lid > 0.01 || Math.abs(f.lidAngle) > 0.02) {
        const inner = isFront ? -1 : 1; // الطرف الداخلي باتجاه الأنف
        const top = y - eh;
        const base = top + lid * eh * 2;
        const slope = f.lidAngle * eh * 0.9;
        ctx.fillStyle = def.skin;
        ctx.beginPath();
        ctx.moveTo(x - w * 1.3, top - 4);
        ctx.lineTo(x + w * 1.3, top - 4);
        const yr = base + (inner > 0 ? slope : -slope) * 0.5;
        const yl = base + (inner > 0 ? -slope : slope) * 0.5;
        ctx.lineTo(x + w * 1.3, yr);
        ctx.lineTo(x - w * 1.3, yl);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x - w * 1.3, yl);
        ctx.lineTo(x + w * 1.3, yr);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ellipse(ctx, x, y, w, eh);
    ctx.stroke();
  }

  function drawBrow(ctx, x, y, len, angle, isFront) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-len / 2, 2);
    ctx.quadraticCurveTo(0, -4, len / 2, 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawMouth(ctx, x, y, f, def, t) {
    const w = R * 0.3 * clamp(f.mouthWidth, 0.25, 1.3);
    const h = R * 0.46 * clamp(f.mouthOpen, 0, 1.2);
    const s = clamp(f.smile, -1, 1);
    const cy = -s * R * 0.11; // ارتفاع زوايا الفم
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    if (h < 3) {
      ctx.lineWidth = 5;
      ctx.beginPath();
      if (f.wobble > 0.3) {
        const n = 6;
        ctx.moveTo(x - w, y + cy);
        for (let i = 1; i <= n; i++) {
          const px = x - w + (2 * w * i) / n;
          const py = y + cy * (1 - Math.abs((i / n) * 2 - 1)) + (i % 2 ? -4 : 4) * f.wobble;
          ctx.lineTo(px, py);
        }
      } else {
        ctx.moveTo(x - w, y + cy);
        ctx.quadraticCurveTo(x, y + s * R * 0.24, x + w, y + cy);
      }
      ctx.stroke();
      return;
    }
    const upperY = y - h * 0.18 + s * R * 0.02;
    const lowerY = y + h + s * R * 0.12;
    ctx.beginPath();
    ctx.moveTo(x - w, y + cy);
    ctx.quadraticCurveTo(x, upperY - (s > 0 ? 0 : h * 0.2), x + w, y + cy);
    ctx.quadraticCurveTo(x, lowerY, x - w, y + cy);
    ctx.closePath();
    ctx.fillStyle = '#4a1526';
    ctx.fill();
    ctx.save();
    ctx.clip();
    // اللسان
    ctx.fillStyle = '#ff6b81';
    ellipse(ctx, x + w * 0.1, lowerY - h * 0.05, w * 0.62, h * 0.45);
    ctx.fill();
    // الأسنان
    if (f.teeth > 0.05) {
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = clamp(f.teeth, 0, 1);
      ctx.fillRect(x - w, upperY - 20, w * 2, 20 + h * 0.34);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    ctx.lineWidth = 4.5;
    ctx.stroke();
  }

  function drawHeadShape(ctx, def, rx, ry) {
    ctx.beginPath();
    if (def.head === 'wide') {
      ctx.ellipse(0, 4, rx * 1.12, ry * 0.94, 0, 0, Math.PI * 2);
    } else if (def.head === 'tall') {
      ctx.ellipse(0, -4, rx * 0.9, ry * 1.1, 0, 0, Math.PI * 2);
    } else {
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    }
  }

  // ===== الشعر (الخصلة الحلزونية هي توقيع خطّوط) =====
  function drawHair(ctx, def, ph, hasHat, behind) {
    const col = def.hairColor;
    const style = def.hair;
    if (style === 'long' && behind) {
      ctx.fillStyle = col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-R * 0.95, -R * 0.2);
      ctx.quadraticCurveTo(-R * 1.25, R * 1.0, -R * 0.55, R * 1.3 + ph.hair * 4);
      ctx.lineTo(R * 0.1, R * 0.9);
      ctx.quadraticCurveTo(-R * 0.1, -R * 0.4, R * 0.3, -R * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }
    if (behind) return;
    if (hasHat) {
      if (style === 'curl') {
        // خصلة صغيرة تطل من تحت القبعة
        ctx.save();
        ctx.translate(R * 0.42, -R * 0.62);
        ctx.rotate(0.4 + ph.curl * 0.6);
        curlStroke(ctx, col, 0.55);
        ctx.restore();
      }
      return;
    }
    if (style === 'curl') {
      ctx.save();
      ctx.translate(R * 0.05, -R * 0.96);
      ctx.rotate(ph.curl);
      curlStroke(ctx, col, 1);
      ctx.restore();
    } else if (style === 'spikes') {
      ctx.fillStyle = col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      const spikes = [[-0.55, -0.72, -0.5], [-0.1, -0.98, 0], [0.38, -0.85, 0.45]];
      for (const [sx, sy, rot] of spikes) {
        ctx.save();
        ctx.translate(sx * R, sy * R + 6);
        ctx.rotate(rot + ph.curl * 0.5);
        ctx.beginPath();
        ctx.moveTo(-13, 6);
        ctx.quadraticCurveTo(-4, -18, 2, -32);
        ctx.quadraticCurveTo(8, -14, 13, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (style === 'bun') {
      ctx.fillStyle = col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ellipse(ctx, -R * 0.35 + ph.curl * 6, -R * 1.02, R * 0.36, R * 0.32);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.0, Math.PI * 1.05, Math.PI * 1.75);
      ctx.lineWidth = 9;
      ctx.strokeStyle = col;
      ctx.stroke();
    } else if (style === 'long') {
      ctx.strokeStyle = col;
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.98, Math.PI * 1.02, Math.PI * 1.85);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(-R * 0.2, -R * 1.02);
      ctx.quadraticCurveTo(R * 0.5, -R * 0.95, R * 0.75, -R * 0.45);
      ctx.quadraticCurveTo(R * 0.2, -R * 0.75, -R * 0.2, -R * 0.6);
      ctx.closePath();
      ctx.fill();
    } else if (style === 'mohawk') {
      ctx.fillStyle = col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-R * 0.6, -R * 0.75);
      for (let i = 0; i <= 5; i++) {
        const a = Math.PI * (1.2 + i * 0.12);
        const rr = R * (i % 2 ? 1.12 : 1.42);
        ctx.lineTo(Math.cos(a) * rr + ph.curl * 5 * (i / 5), Math.sin(a) * rr);
      }
      ctx.lineTo(R * 0.55, -R * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  function curlStroke(ctx, col, s) {
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(0, 6 * s);
      ctx.bezierCurveTo(-4 * s, -24 * s, 18 * s, -40 * s, 30 * s, -52 * s);
      ctx.bezierCurveTo(44 * s, -66 * s, 36 * s, -88 * s, 20 * s, -84 * s);
      ctx.bezierCurveTo(6 * s, -80 * s, 10 * s, -62 * s, 22 * s, -64 * s);
    };
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    path();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 15 * Math.max(0.7, s);
    ctx.stroke();
    path();
    ctx.strokeStyle = col;
    ctx.lineWidth = 8.5 * Math.max(0.7, s);
    ctx.stroke();
  }

  // ===== كائن الشخصية الحي =====
  class Character {
    constructor(def) {
      this.def = def;
      this.springs = {};
      for (const k in SPRING_KEYS) this.springs[k] = new Spring(POSE_BASE[k], SPRING_KEYS[k][0], SPRING_KEYS[k][1]);
      this.face = Object.assign({}, FACE_BASE);
      this.pose = Object.assign({}, POSE_BASE);
      this.phys = {
        curl: new Spring(0, 70, 0.14),
        hair: 0,
        hat: new Spring(0, 90, 0.16),
        cape: [new Spring(0.2, 60, 0.35), new Spring(0.2, 45, 0.3), new Spring(0.2, 35, 0.28)],
        balloon: new Spring(0, 18, 0.12),
        scarf: new Spring(0.3, 50, 0.25),
      };
      this.prevHead = null;
      this.prevVel = { x: 0, y: 0 };
      this.state = null;
      this.fresh = true;
    }

    reset() {
      this.fresh = true;
      this.prevHead = null;
    }

    // target: { x, y, dir, rot, sx, sy, pose, face, outfit, ... }
    update(target, dt, time) {
      dt = clamp(dt, 0, 0.1);
      const p = target.pose;
      const out = Object.assign({}, p);
      for (const k in SPRING_KEYS) {
        const sp = this.springs[k];
        if (this.fresh) sp.reset(p[k]);
        out[k] = target.snap ? (sp.reset(p[k]), p[k]) : sp.step(p[k], dt);
      }
      this.pose = out;
      // تنعيم تعابير الوجه
      const tf = target.face;
      const rate = 1 - Math.exp(-dt * 22);
      const fastRate = 1 - Math.exp(-dt * 38);
      for (const k of FACE_KEYS) {
        const r = k === 'mouthOpen' || k === 'mouthWidth' || k === 'teeth' ? fastRate : rate;
        this.face[k] = this.fresh ? tf[k] : lerp(this.face[k], tf[k], r);
      }
      this.face.eyeShape = tf.eyeShape;
      this.face.blink = tf.blink;

      // الفيزياء الثانوية: نحسب سرعة الرأس في الإحداثيات المحلية
      const rig = computeRig(this.pose);
      const s = (this.def.scale || 1);
      const hx = target.x + rig.head.x * s * target.dir, hy = target.y + rig.head.y * s;
      const ph = this.phys;
      if (this.fresh || !this.prevHead || dt <= 0) {
        this.prevHead = { x: hx, y: hy };
        this.prevVel = { x: 0, y: 0 };
        ph.curl.reset(0);
        ph.hat.reset(0);
        ph.cape.forEach((c) => c.reset(0.2));
        ph.balloon.reset(0);
        ph.scarf.reset(0.3);
      } else {
        const vx = ((hx - this.prevHead.x) / dt) * target.dir;
        const vy = (hy - this.prevHead.y) / dt;
        this.prevHead = { x: hx, y: hy };
        const ax = (vx - this.prevVel.x) / dt, ay = (vy - this.prevVel.y) / dt;
        this.prevVel = { x: vx, y: vy };
        const kick = clamp(-ax * 0.00006 + ay * 0.00004, -0.6, 0.6);
        ph.curl.vel += kick * 10;
        ph.curl.step(clamp(-vx * 0.0009, -0.7, 0.7), dt);
        ph.hat.vel += clamp(ay * 0.00005, -0.5, 0.5) * 10;
        ph.hat.step(0, dt);
        const speed = Math.abs(vx);
        const fall = clamp(vy * 0.0016, -0.6, 2.2);
        const flutter = speed > 120 ? noise1(time * 9) * 0.25 : 0;
        let prev = 0.18 + clamp(speed * 0.0022, 0, 1.25) + fall;
        ph.cape.forEach((c, i) => {
          c.step(prev + flutter * (i + 1) * 0.5, dt);
          prev = c.v + 0.05;
        });
        ph.balloon.step(clamp(-vx * 0.0012, -0.8, 0.8) + Math.sin(time * 1.3) * 0.08, dt);
        ph.scarf.step(0.3 + clamp(speed * 0.0025, 0, 1.2) + fall * 0.5, dt);
      }
      ph.hair = Math.sin(time * 2) * 0.5;
      // دوران ناعم عند تغيير الاتجاه (الشخصية "تلتف")
      if (this.fresh || this.dirVis === undefined) this.dirVis = target.dir;
      else this.dirVis = lerp(this.dirVis, target.dir, 1 - Math.exp(-dt * 16));
      this.rig = rig;
      this.state = target;
      this.fresh = false;
    }

    draw(ctx, time) {
      const st = this.state;
      if (!st || st.hidden) return;
      const def = this.def;
      const p = this.pose;
      const f = this.face;
      const rig = this.rig;
      const outfit = st.outfit || def.outfit;
      const O = KS.outfits;
      const s = def.scale || 1;

      // الظل على الأرض
      if (st.y > -2000) {
        const lift = clamp(-st.y / 600, 0, 1);
        ctx.save();
        ctx.fillStyle = 'rgba(20,16,40,' + (0.22 * (1 - lift * 0.8)) + ')';
        const groundY = st.groundY || 0;
        ellipse(ctx, st.x + (st.shadowDX || 0), groundY + 2, 70 * s * (1 - lift * 0.5) * (st.lying ? 2.4 : 1), 13 * s * (1 - lift * 0.5));
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.scale(this.visDir(), 1);
      if (st.rot) {
        ctx.translate(st.pivotX || 0, st.pivotY || 0);
        ctx.rotate(st.rot);
        ctx.translate(-(st.pivotX || 0), -(st.pivotY || 0));
      }
      ctx.scale(s * (st.sx || 1), s * (st.sy || 1));

      const ctxInfo = { ctx, rig, def, outfit, phys: this.phys, time, face: f, st, vis: this.visDir() };

      // ما خلف الجسم
      O.drawBehind(ctxInfo);
      // الذراع الخلفية
      O.drawSleeve(ctxInfo, rig.armB, true);
      limb(ctx, rig.armB.s, rig.armB.e, rig.armB.h, 10, INK);
      O.drawSleeve(ctxInfo, rig.armB, false);
      glove(ctx, rig.armB.h, 12, rig.armB.angle);
      // الساق الخلفية
      limb(ctx, rig.legB.hip, rig.legB.knee, rig.legB.foot, 10.5, INK);
      O.drawPants(ctxInfo, rig.legB);
      O.drawShoe(ctxInfo, rig.legB, true);
      // الساق الأمامية
      limb(ctx, rig.legF.hip, rig.legF.knee, rig.legF.foot, 10.5, INK);
      O.drawPants(ctxInfo, rig.legF);
      O.drawShoe(ctxInfo, rig.legF, false);
      // الجذع
      ctx.strokeStyle = INK;
      ctx.lineWidth = 11.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rig.hip.x, rig.hip.y);
      ctx.lineTo(rig.neck.x, rig.neck.y);
      ctx.stroke();
      O.drawTop(ctxInfo);
      // الرقبة والرأس
      const hd = rig.head;
      ctx.save();
      ctx.translate(hd.x, hd.y);
      ctx.rotate(hd.rot);
      const hsx = 1 + (st.headSquash || 0), hsy = 1 - (st.headSquash || 0);
      O.drawHatBehind(ctxInfo);
      drawHair(ctx, def, this.phys ? { curl: this.phys.curl.v, hair: this.phys.hair } : { curl: 0, hair: 0 }, outfit.hat !== 'none' && outfit.hat !== 'headphones', true);
      ctx.fillStyle = def.skin;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      drawHeadShape(ctx, def, R * hsx, R * hsy);
      ctx.fill();
      // احمرار الغضب
      if (f.tint > 0.02) {
        ctx.save();
        ctx.clip();
        const g = ctx.createLinearGradient(0, R, 0, -R);
        g.addColorStop(0, 'rgba(232,40,40,' + 0.55 * f.tint + ')');
        g.addColorStop(1, 'rgba(232,40,40,0)');
        ctx.fillStyle = g;
        ctx.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6);
        ctx.restore();
        drawHeadShape(ctx, def, R * hsx, R * hsy);
      }
      ctx.stroke();
      this.drawFace(ctx, f, time);
      drawHair(ctx, def, { curl: this.phys.curl.v, hair: this.phys.hair }, outfit.hat !== 'none' && outfit.hat !== 'headphones', false);
      O.drawFaceAcc(ctxInfo);
      O.drawGlasses(ctxInfo);
      O.drawHat(ctxInfo);
      ctx.restore();
      // الذراع الأمامية والأداة
      O.drawExtraFront(ctxInfo);
      O.drawSleeve(ctxInfo, rig.armF, true);
      limb(ctx, rig.armF.s, rig.armF.e, rig.armF.h, 10, INK);
      O.drawSleeve(ctxInfo, rig.armF, false);
      O.drawProp(ctxInfo, rig.armF);
      glove(ctx, rig.armF.h, 12.5, rig.armF.angle);
      O.drawPropFront(ctxInfo, rig.armF);
      ctx.restore();
    }

    visDir() {
      const st = this.state;
      let d = (this.dirVis === undefined ? st.dir : this.dirVis) * (st.flip || 1);
      if (Math.abs(d) < 0.06) d = d < 0 ? -0.06 : 0.06;
      return d;
    }

    // تحويل نقطة من إحداثيات الشخصية إلى إحداثيات العالم (لوضع المؤثرات)
    toWorld(px, py) {
      const st = this.state;
      const s = this.def.scale || 1;
      let x = px * s * (st.sx || 1), y = py * s * (st.sy || 1);
      if (st.rot) {
        const c = Math.cos(st.rot), sn = Math.sin(st.rot);
        const ox = x - (st.pivotX || 0), oy = y - (st.pivotY || 0);
        x = ox * c - oy * sn + (st.pivotX || 0);
        y = ox * sn + oy * c + (st.pivotY || 0);
      }
      return { x: st.x + x * this.visDir(), y: st.y + y };
    }

    anchors() {
      const rig = this.rig;
      const h = rig.head;
      return {
        head: this.toWorld(h.x, h.y),
        headTop: this.toWorld(h.x, h.y - R * 1.05),
        face: this.toWorld(h.x + R * 0.3, h.y),
        eye: this.toWorld(h.x + R * 0.45, h.y - R * 0.02),
        side: this.toWorld(h.x - R * 0.75, h.y - R * 0.35),
        feet: this.toWorld(0, 0),
        chest: this.toWorld(rig.shoulder.x, rig.shoulder.y + 30),
        dir: this.visDir() < 0 ? -1 : 1,
        scale: this.def.scale || 1,
      };
    }

    drawFace(ctx, f, time) {
      const def = this.def;
      const fx = R * 0.17;
      const blink = f.blink || 0;
      const ff = Object.assign({}, f);
      if (blink > 0 && (ff.eyeShape === 'normal' || ff.eyeShape === 'star')) {
        ff.eyeOpen = ff.eyeOpen * (1 - blink);
        if (blink > 0.85) ff.eyeShape = 'closed';
      }
      // الخدود
      ctx.fillStyle = def.cheek || '#ff8fa3';
      ctx.globalAlpha = clamp(0.18 + f.blush * 0.55, 0, 0.85);
      ellipse(ctx, fx + R * 0.52, R * 0.26, R * 0.17, R * 0.1);
      ctx.fill();
      ellipse(ctx, fx - R * 0.5, R * 0.26, R * 0.15, R * 0.09);
      ctx.fill();
      ctx.globalAlpha = 1;
      // العيون
      const ey = -R * 0.04;
      const ew = R * 0.2, eh = R * 0.27;
      drawEye(ctx, fx - R * 0.29, ey, ew * 0.94, eh * 0.96, ff, false, time, def);
      drawEye(ctx, fx + R * 0.3, ey, ew * 1.04, eh * 1.02, ff, true, time, def);
      // الحواجب
      if (ff.eyeShape !== 'spiral') {
        const by = -R * 0.43 + f.browY * R * 0.1;
        const ang = f.browAngle * 0.42;
        drawBrow(ctx, fx - R * 0.3, by + (ff.eyeOpen > 1.1 ? -6 : 0), R * 0.27, ang, false);
        drawBrow(ctx, fx + R * 0.31, by - f.browAsym * R * 0.14 + (ff.eyeOpen > 1.1 ? -6 : 0), R * 0.29, -ang - f.browAsym * 0.25, true);
      }
      // الفم
      drawMouth(ctx, fx * 1.15 + f.mouthSide * R * 0.1, R * 0.47, f, def, time);
    }
  }

  // صورة مصغرة للشخصية (لبطاقات الواجهة)
  function drawPortrait(ctx, def, w, h, emotion, time) {
    const ch = new Character(def);
    const E = EMOTIONS[emotion || 'happy'];
    const pose = Object.assign({}, POSE_BASE, E.pose);
    const face = Object.assign({}, FACE_BASE, E.face, { blink: 0 });
    ch.update({ x: 0, y: 0, dir: 1, pose, face, outfit: def.outfit, snap: true }, 0, time || 0);
    ctx.save();
    ctx.translate(w / 2, h * 0.93);
    const k = (h * 0.8) / 440;
    ctx.scale(k, k);
    ch.draw(ctx, time || 0);
    ctx.restore();
  }

  KS.character = {
    INK, R, TORSO, STAND_HIP, THIGH, SHIN, UPPER, FORE,
    DEFAULT_CHARACTERS, EMOTIONS, FACE_BASE, POSE_BASE, VISEMES,
    Character, computeRig, limb, glove, drawPortrait,
  };
})();
