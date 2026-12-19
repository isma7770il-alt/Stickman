/* المحرك الحركي: يحسب وضعية كل شخصية ووجهها والكاميرا والترجمة في أي لحظة */
(() => {
  const KS = (window.KS = window.KS || {});
  const { clamp, lerp, smooth, ease, envelope, hash, noise1 } = KS.util;
  const C = KS.character;

  function bsearch(list, t, key) {
    let lo = 0, hi = list.length - 1, ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid][key] <= t) {
        ans = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    return ans;
  }

  class Animator {
    constructor() {
      this.P = null;
      this.chars = {};
      this.lastT = null;
      this.voice = null;
      this.camSmooth = null;
    }

    setProject(P, voice) {
      this.P = P;
      this.voice = voice || null;
      const old = this.chars;
      this.chars = {};
      P.chars.forEach((def, i) => {
        const ch = old[def.id] && JSON.stringify(old[def.id].def) === JSON.stringify(def) ? old[def.id] : new C.Character(def);
        ch.def = def;
        ch.seed = i * 1.73 + 0.4;
        ch.reset();
        this.chars[def.id] = ch;
      });
      // فهرسة الحركات لكل شخصية
      this.actionsBy = {};
      for (const a of P.actions) (this.actionsBy[a.who] = this.actionsBy[a.who] || []).push(a);
      this.linesBy = {};
      for (const l of P.lines) if (l.who) (this.linesBy[l.who] = this.linesBy[l.who] || []).push(l);
      this.lastT = null;
      this.camSmooth = null;
    }

    sceneAt(t) {
      const S = this.P.scenes;
      for (let i = S.length - 1; i >= 0; i--) if (t >= S[i].start) return S[i];
      return S[0];
    }

    lineAt(t, who) {
      const list = who ? this.linesBy[who] || [] : this.P.lines;
      const i = bsearch(list, t, 'start');
      if (i < 0) return null;
      const l = list[i];
      return t <= l.end ? l : null;
    }

    emotionAt(id, t, scene) {
      const list = this.P.emotions[id] || [];
      let cur = null;
      for (const e of list) {
        if (e.start > t) break;
        if (e.start < scene.start - 0.3) continue;
        cur = e;
      }
      if (!cur) return { id: 'neutral', start: scene.start };
      if (!cur.sticky && t > cur.end) return { id: 'neutral', start: cur.end };
      return { id: cur.emotion, start: cur.start };
    }

    outfitAt(id, t) {
      const list = this.P.outfits[id];
      let o = list[0].outfit;
      for (const e of list) if (e.t <= t) o = e.outfit;
      return o;
    }

    baseState(scene, id, t) {
      const s0 = scene.startState[id] || { x: scene.slots[id] || 0, where: 'stage' };
      const st = { x: s0.x, where: s0.where, active: [] };
      for (const a of this.actionsBy[id] || []) {
        if (a.scene !== scene.index || a.start > t) continue;
        if (t >= a.start + a.dur) {
          if (a.type === 'walk' || a.type === 'run' || a.type === 'enter' || a.type === 'exit') st.x = a.x1;
          if (a.type === 'enter' || a.type === 'land') st.where = 'stage';
          if (a.type === 'exit') st.where = 'off';
          if (a.type === 'fly') st.where = 'sky';
        } else {
          st.active.push(a);
        }
      }
      let turns = 0;
      for (const tt of this.P.turns[id] || []) if (tt >= scene.start && tt <= t) turns++;
      st.turned = turns % 2 === 1;
      return st;
    }

    // ===== الإطار الكامل =====
    frame(t, dt, format) {
      const P = this.P;
      if (!P) return null;
      this.portrait = format === 'portrait';
      const seek = this.lastT === null || t < this.lastT - 0.001 || t - this.lastT > 0.35;
      if (seek) {
        for (const id in this.chars) this.chars[id].reset();
        this.camSmooth = null;
        dt = 0;
      }
      this.lastT = t;
      const scene = this.sceneAt(t);
      const speakLine = this.lineAt(t, null);
      const activeSpeaker = speakLine && speakLine.who && scene.chars.indexOf(speakLine.who) !== -1 ? speakLine.who : null;

      // الحالة الأساسية للجميع
      const bases = {};
      for (const id of scene.chars) bases[id] = this.baseState(scene, id, t);

      const out = { t, scene, chars: [], effects: [], speaker: activeSpeaker };
      for (const id of scene.chars) {
        const ch = this.chars[id];
        if (!ch) continue;
        const target = this.computeTarget(ch, id, t, scene, bases, activeSpeaker, out.effects);
        ch.update(target, dt, t);
        out.chars.push(ch);
      }
      // ترتيب الرسم: الأبعد أولاً (الأصغر y ثم حسب x)
      out.chars.sort((a, b) => (a.state.layer || 0) - (b.state.layer || 0));
      // مؤثرات من الخط الزمني (سحابة تبديل الملابس، كلمات الارتطام)
      for (const f of P.fx) {
        if (t >= f.t && t <= f.t + f.dur && scene.chars.indexOf(f.who) !== -1) {
          out.effects.push({ type: f.type, who: f.who, u: t - f.t, dur: f.dur, text: f.text });
        }
      }
      out.camera = this.cameraTarget(t, scene, bases, activeSpeaker, format, dt);
      out.captions = this.captionState(t, format);
      out.transition = this.transitionAt(t);
      return out;
    }

    computeTarget(ch, id, t, scene, bases, speaker, effects) {
      const base = bases[id];
      const seed = ch.seed;
      const emo = this.emotionAt(id, t, scene);
      const E = C.EMOTIONS[emo.id] || C.EMOTIONS.neutral;
      const pose = Object.assign({}, C.POSE_BASE, E.pose);
      const face = Object.assign({}, C.FACE_BASE, E.face);
      pose.footF = { x: 18, y: 0 };
      pose.footB = { x: -14, y: 0 };
      const M = { x: base.x, y: 0, rot: 0, sx: 1, sy: 1, flip: 1, pivotX: 0, pivotY: 0, hidden: false, lying: false, layer: 0, headSquash: 0 };

      // من يواجه؟
      const others = Object.keys(bases).filter((o) => o !== id && bases[o].where === 'stage');
      let dir;
      if (speaker && speaker !== id && bases[speaker]) dir = bases[speaker].x >= base.x ? 1 : -1;
      else if (others.length) {
        const ox = others.reduce((a, o) => a + bases[o].x, 0) / others.length;
        dir = ox >= base.x ? 1 : -1;
      } else dir = base.x > 30 ? -1 : 1;
      if (base.turned) dir = -dir;

      // التنفس والحركة الخاملة
      pose.breath = 1 + 0.014 * Math.sin(t * 2.2 + seed);
      pose.lean += 0.016 * Math.sin(t * 1.1 + seed);
      pose.aF += 0.045 * Math.sin(t * 1.6 + seed);
      pose.aB += 0.045 * Math.sin(t * 1.4 + seed + 1);
      pose.headTilt += 0.035 * Math.sin(t * 0.9 + seed);
      if (E.bounce) pose.crouch += 0.035 * E.bounce * (0.5 + 0.5 * Math.sin(t * 7 + seed));
      if (E.shake) pose.eF += Math.sin(t * 24) * 0.2 * E.shake;
      if (E.laugh) {
        pose.hipDY = Math.sin(t * 28) * 3.5;
        pose.lean += Math.sin(t * 14) * 0.05;
        pose.headTilt += Math.sin(t * 14) * 0.07;
      }
      if (E.shiver) {
        M.x += Math.sin(t * 55) * 2.4;
        pose.footF = { x: 9, y: 0 };
        pose.footB = { x: -3, y: 0 };
      }
      if (E.rub) {
        pose.eF += Math.sin(t * 13) * 0.24;
        pose.eB -= Math.sin(t * 13) * 0.24;
      }
      if (E.pump) {
        const k = Math.sin(t * 9);
        pose.aF += k * 0.5;
        pose.aB += k * 0.5;
        pose.crouch += 0.08 * (0.5 + 0.5 * Math.sin(t * 18));
      }
      if (E.wobbleBody) {
        M.rot = Math.sin(t * 2.6) * 0.06;
        pose.lean += Math.sin(t * 2.1) * 0.12;
        pose.headTilt += Math.sin(t * 3.1) * 0.15;
      }
      // قفزة مفاجأة في بداية الصدمة (Anticipation)
      const eu = t - emo.start;
      if (emo.id === 'shocked' && eu >= 0 && eu < 0.4) {
        const k = Math.sin((eu / 0.4) * Math.PI);
        M.y -= k * 34;
        M.sy *= 1 + 0.14 * k;
        M.sx *= 1 - 0.07 * k;
      }

      // الكلام: الفم + إيماءات اليد
      const line = this.lineAt(t, id);
      const talking = !!line && line.scene === scene.index;
      if (talking) {
        const words = line.words;
        const wi = bsearch(words, t, 'start');
        if (wi >= 0) {
          const w = words[wi];
          const g = Math.exp(-(t - w.start) * 5) * (w.emph ? 1.8 : 1);
          const sgn = hash(wi * 3.1 + line.id) > 0.45 ? 1 : -0.5;
          pose.aF += E.gesture * 0.42 * g * sgn;
          pose.eF += E.gesture * 0.5 * g;
          pose.aB -= E.gesture * 0.18 * g * (w.emph ? 1 : 0);
          pose.headTilt += 0.08 * g * (hash(wi * 7 + line.id) - 0.5) * 2;
          pose.lean += 0.035 * g;
        }
        this.applyMouth(face, line, t, E, id);
        face.lookX = E.face.lookX !== undefined ? E.face.lookX : 0.35;
      } else {
        if (speaker && speaker !== id) {
          face.lookX = E.face.lookX !== undefined ? E.face.lookX : 0.55;
          face.lookY = E.face.lookY !== undefined ? E.face.lookY : -0.05;
        }
      }
      face.lookX += noise1(t * 0.8 + seed * 3) * 0.12;
      face.lookY += noise1(t * 0.6 + seed * 5) * 0.08;

      // الرمش
      const W = 3.3, tt = t + seed * 2;
      const k = Math.floor(tt / W);
      const off = 0.4 + hash(k + seed) * 2.4;
      const local = tt - k * W - off;
      face.blink = local >= 0 && local < 0.16 ? 1 - Math.abs(local / 0.08 - 1) : 0;

      // الحركات النشطة
      const active = base.active;
      let hidden = base.where !== 'stage';
      for (const a of active) {
        const u = t - a.start;
        if (a.type === 'enter' || a.type === 'exit' || a.type === 'land') hidden = false;
        if (a.type === 'fly') hidden = false;
        const ddir = this.applyAction(a, u, pose, face, M, effects, id, t);
        if (ddir) dir = ddir;
      }
      M.hidden = hidden;
      // في الشورتس نقرّب الشخصيات من بعضها لتظهر معاً في الإطار العمودي
      if (this.portrait) M.x *= 0.62;

      // مؤثرات المشاعر
      const fxType = { angry: 'steam', embarrassed: 'sweat', scared: 'sweat', sad: 'tear', dizzy: 'stars', thinking: 'think', laughing: 'haha', excited: 'sparkle', shocked: 'shock' }[emo.id];
      if (fxType && !hidden) effects.push({ type: fxType, who: id, u: t - emo.start, t });

      return {
        x: M.x, y: M.y, dir, rot: M.rot, sx: M.sx, sy: M.sy, flip: M.flip, pivotX: M.pivotX, pivotY: M.pivotY,
        hidden: M.hidden, lying: M.lying, layer: M.layer, headSquash: M.headSquash,
        pose, face, outfit: this.outfitAt(id, t), talking, emotion: emo.id,
      };
    }

    applyMouth(face, line, t, E, id) {
      const vo = this.voice;
      let vis = null, open = null;
      if (vo && vo.mode === 'file' && vo.frames) {
        const fr = vo.frameAt(t);
        if (fr) {
          open = fr.open;
          vis = fr.v;
        }
      } else {
        const i = bsearch(line.visemes, t, 't0');
        if (i >= 0 && t <= line.visemes[i].t1) vis = line.visemes[i].v;
        else vis = 'rest';
      }
      const V = C.VISEMES[vis] || C.VISEMES.rest;
      face.mouthOpen = open !== null ? Math.min(V.mouthOpen + 0.15, open) : V.mouthOpen;
      face.mouthWidth = V.mouthWidth * (E.face.mouthWidth ? 0.7 + E.face.mouthWidth * 0.4 : 1);
      face.teeth = V.teeth ? 1 : E.face.teeth ? E.face.teeth * 0.6 : 0;
      face.smile = clamp((E.face.smile !== undefined ? E.face.smile : 0.35) * 0.75, -0.6, 0.8);
      face.wobble = 0;
    }

    applyAction(a, u, pose, face, M, effects, id, t) {
      const D = a.dur;
      let dir = null;
      const blend = (k, v, w) => (pose[k] = lerp(pose[k], v, w));
      switch (a.type) {
        case 'wave': {
          const w = envelope(u, D, 0.2, 0.3);
          blend('aF', 2.8, w);
          blend('eF', 0.35 + 0.55 * Math.sin(u * 13), w);
          face.smile = Math.max(face.smile, 0.7 * w);
          break;
        }
        case 'point': {
          const w = envelope(u, D, 0.15, 0.25);
          blend('aF', 1.5, w);
          blend('eF', 0.05, w);
          break;
        }
        case 'clap': {
          const w = envelope(u, D, 0.2, 0.25);
          const k = Math.sin(u * 21);
          blend('aF', 1.1, w);
          blend('eF', 0.75 + 0.35 * k, w);
          blend('aB', 1.35, w);
          blend('eB', 0.55 - 0.3 * k, w);
          face.smile = Math.max(face.smile, 0.8 * w);
          break;
        }
        case 'shrug': {
          const w = envelope(u, D, 0.25, 0.3);
          blend('aF', 0.35, w);
          blend('eF', 1.65, w);
          blend('aB', -0.35, w);
          blend('eB', -1.65, w);
          blend('headTilt', -0.14, w);
          pose.hipDY = (pose.hipDY || 0) - 5 * w;
          face.browY = lerp(face.browY, -0.9, w);
          face.mouthSide = lerp(face.mouthSide, 0.6, w);
          face.smile = lerp(face.smile, -0.25, w);
          break;
        }
        case 'facepalm': {
          const w = envelope(u, D, 0.3, 0.35);
          blend('aF', 2.0, w);
          blend('eF', 1.46, w);
          blend('headTilt', 0.32, w);
          if (w > 0.6) face.eyeShape = 'closed';
          face.smile = lerp(face.smile, -0.45, w);
          break;
        }
        case 'bow': {
          const w = envelope(u, D, 0.4, 0.4);
          blend('lean', 0.85, w);
          blend('headTilt', 0.25, w);
          blend('aF', -0.75, w);
          blend('aB', -0.95, w);
          if (w > 0.6) face.eyeShape = 'happy';
          break;
        }
        case 'jump': {
          const H = a.params.high ? 330 : 170;
          const A1 = 0.22, landT = D - 0.26;
          if (u < A1) {
            const c = smooth(u / A1);
            pose.crouch += 0.5 * c;
            M.sy *= 1 - 0.14 * c;
            M.sx *= 1 + 0.1 * c;
            blend('aF', -0.9, c);
            blend('aB', -1.1, c);
          } else if (u < landT) {
            const s = (u - A1) / (landT - A1);
            M.y -= H * 4 * s * (1 - s);
            const st = 0.18 * Math.abs(1 - 2 * s);
            M.sy *= 1 + st;
            M.sx *= 1 - st * 0.5;
            const w = smooth(clamp(s / 0.2, 0, 1));
            blend('aF', 2.6, w);
            blend('aB', -2.5, w);
            blend('eF', 0.2, w);
            blend('eB', -0.2, w);
            const tuck = Math.sin(Math.PI * s);
            pose.footF = { x: 26, y: -40 * tuck };
            pose.footB = { x: -6, y: -28 * tuck };
            face.mouthOpen = Math.max(face.mouthOpen, 0.5);
            face.smile = Math.max(face.smile, 0.4);
            if (s < 0.5) effects.push({ type: 'speed', who: id, u, vertical: true });
          } else {
            const c = clamp((u - landT) / 0.26, 0, 1);
            const q = Math.sin(Math.PI * c);
            M.sy *= 1 - 0.2 * q;
            M.sx *= 1 + 0.14 * q;
            pose.crouch += 0.45 * q;
            if (c < 0.5) effects.push({ type: 'dust', who: id, u: u - landT });
          }
          break;
        }
        case 'fly': {
          const A1 = 0.3;
          if (u < A1) {
            const c = smooth(u / A1);
            pose.crouch += 0.55 * c;
            M.sy *= 1 - 0.15 * c;
            M.sx *= 1 + 0.1 * c;
            blend('aF', -0.6, c);
          } else {
            const s = u - A1;
            M.y -= 3400 * s * s + 500 * s;
            M.sy *= 1.25;
            M.sx *= 0.86;
            pose.aF = 2.95;
            pose.eF = 0;
            pose.aB = -0.35;
            pose.eB = 0.1;
            pose.footF = { x: 4, y: -6 };
            pose.footB = { x: -12, y: -2 };
            face.smile = 0.9;
            face.eyeShape = 'normal';
            face.lid = 0.3;
            effects.push({ type: 'speed', who: id, u, vertical: true, strong: true });
            if (s < 0.15) effects.push({ type: 'dust', who: id, u: s });
          }
          break;
        }
        case 'land': {
          const fallT = 0.45;
          if (u < fallT) {
            const s = u / fallT;
            M.y -= 1700 * (1 - s) * (1 - s);
            M.sy *= 1.22;
            M.sx *= 0.85;
            pose.aF = 2.6 + 0.4 * Math.sin(u * 25);
            pose.aB = -2.6 + 0.4 * Math.sin(u * 25 + 1);
            face.eyeOpen = 1.35;
            face.pupil = 0.5;
            face.mouthOpen = 0.9;
            face.mouthWidth = 0.4;
            effects.push({ type: 'speed', who: id, u, vertical: true, strong: true, down: true });
          } else {
            const c = u - fallT;
            const sq = Math.exp(-c * 7);
            M.sy *= 1 - 0.45 * sq + 0.1 * Math.exp(-c * 3) * Math.sin(c * 18);
            M.sx *= 1 + 0.35 * sq;
            pose.crouch += 0.6 * sq;
            pose.aF = lerp(pose.aF, 1.6, sq);
            pose.aB = lerp(pose.aB, -1.6, sq);
            face.eyeShape = 'spiral';
            face.mouthOpen = 0.25;
            face.smile = -0.2;
            face.wobble = 0.5;
            M.headSquash = 0.18 * sq;
            if (c < 0.6) effects.push({ type: 'dust', who: id, u: c, big: true });
            effects.push({ type: 'stars', who: id, u: c, t });
          }
          break;
        }
        case 'fall': {
          const trip = 0.15, down = 0.55, up = 0.6;
          const lieEnd = D - up;
          M.pivotY = 0;
          if (u < trip) {
            const c = u / trip;
            M.y -= Math.sin(c * Math.PI) * 22;
            pose.lean -= 0.15 * c;
            pose.aF = 2.4;
            pose.aB = -2.0;
            face.eyeOpen = 1.3;
            face.pupil = 0.55;
            face.mouthOpen = 0.6;
            face.mouthWidth = 0.4;
          } else if (u < down) {
            const r = ease.inQuad((u - trip) / (down - trip));
            M.rot = -1.52 * r;
            M.y -= 46 * r;
            pose.aF = 2.6 + Math.sin(u * 30) * 0.3;
            pose.aB = -2.3 + Math.sin(u * 30 + 1) * 0.3;
            pose.footF = { x: 30, y: -30 * r };
            face.eyeOpen = 1.35;
            face.pupil = 0.5;
            face.mouthOpen = 0.8;
            face.mouthWidth = 0.4;
          } else if (u < lieEnd) {
            const c = u - down;
            M.rot = -1.52 + 0.12 * Math.exp(-c * 7) * Math.sin(c * 26);
            M.y -= 46 + 10 * Math.exp(-c * 7) * Math.abs(Math.sin(c * 20));
            M.lying = true;
            pose.aF = 1.85;
            pose.eF = 0.25;
            pose.aB = -1.85;
            pose.eB = 0.3;
            pose.footF = { x: 34, y: -26 };
            pose.footB = { x: -10, y: -8 };
            face.eyeShape = 'spiral';
            face.mouthOpen = 0.15;
            face.smile = -0.3;
            face.wobble = 0.6;
            effects.push({ type: 'stars', who: id, u: c, t, lying: true });
          } else {
            const r = ease.outCubic(clamp((u - lieEnd) / up, 0, 1));
            M.rot = -1.52 * (1 - r);
            M.y -= 46 * (1 - r) + Math.sin(Math.PI * r) * 40;
            face.eyeShape = r < 0.5 ? 'spiral' : 'normal';
          }
          break;
        }
        case 'walk':
        case 'run':
        case 'enter':
        case 'exit': {
          const fast = a.type !== 'walk';
          const p = clamp(u / D, 0, 1);
          // بداية وتوقف ناعمان
          const e = D > 0.6 ? easeTravel(p, 0.12 / D * 1.5) : smooth(p);
          M.x = lerp(a.x0, a.x1, e);
          const dist = Math.abs(M.x - a.x0);
          const stride = fast ? 230 : 150;
          const phi = (dist / stride) * Math.PI * 2;
          const A2 = fast ? 44 : 30, lift = fast ? 38 : 22;
          const w = envelope(u, D, 0.12, 0.15);
          pose.footF = { x: 16 + A2 * Math.sin(phi) * w, y: -lift * Math.max(0, Math.cos(phi)) * w };
          pose.footB = { x: -12 + A2 * Math.sin(phi + Math.PI) * w, y: -lift * Math.max(0, Math.cos(phi + Math.PI)) * w };
          pose.hipDY = (pose.hipDY || 0) - 5 * Math.cos(2 * phi) * w;
          pose.aF = lerp(pose.aF, (fast ? 0.3 : 0.15) - (fast ? 0.95 : 0.55) * Math.sin(phi), w);
          pose.aB = lerp(pose.aB, -(fast ? 0.3 : 0.15) + (fast ? 0.95 : 0.55) * Math.sin(phi), w);
          pose.eF = lerp(pose.eF, fast ? 1.4 : 0.35, w);
          pose.eB = lerp(pose.eB, fast ? 1.4 : 0.35, w);
          pose.lean += (fast ? 0.22 : 0.07) * w;
          if (fast) M.y -= 12 * Math.abs(Math.sin(phi)) * w;
          dir = a.x1 >= a.x0 ? 1 : -1;
          if (fast && w > 0.5) effects.push({ type: 'speed', who: id, u, dir });
          break;
        }
        case 'dance': {
          const w = envelope(u, D, 0.2, 0.25);
          const phi = u * 8;
          pose.hipX = Math.sin(phi) * 12 * w;
          pose.lean += Math.sin(phi) * 0.12 * w;
          blend('aF', 1.6 + Math.sin(phi) * 1.1, w);
          blend('aB', -1.6 + Math.sin(phi + Math.PI) * 1.1, w);
          blend('eF', 0.6, w);
          blend('eB', 0.6, w);
          pose.footF = { x: 18, y: -Math.max(0, Math.sin(phi)) * 22 * w };
          pose.footB = { x: -14, y: -Math.max(0, -Math.sin(phi)) * 22 * w };
          pose.crouch += 0.12 * (0.5 + 0.5 * Math.sin(phi * 2)) * w;
          if (w > 0.5) {
            face.eyeShape = 'happy';
            face.smile = 1;
            face.mouthOpen = Math.max(face.mouthOpen, 0.35);
          }
          break;
        }
        case 'spin': {
          const p = u / D;
          M.flip = Math.cos(p * Math.PI * 4);
          if (Math.abs(M.flip) < 0.08) M.flip = M.flip < 0 ? -0.08 : 0.08;
          M.y -= Math.sin(Math.PI * p) * 50;
          blend('aF', 1.5, Math.sin(Math.PI * p));
          blend('aB', -1.5, Math.sin(Math.PI * p));
          break;
        }
        case 'shiver': {
          const w = envelope(u, D, 0.1, 0.2);
          M.x += Math.sin(u * 60) * 3.2 * w;
          face.eyeOpen = lerp(face.eyeOpen, 1.25, w);
          face.pupil = lerp(face.pupil, 0.6, w);
          face.wobble = Math.max(face.wobble, w);
          pose.crouch += 0.2 * w;
          blend('aF', 0.6, w);
          blend('eF', 2.0, w);
          break;
        }
      }
      return dir;
    }

    // ===== الكاميرا التلقائية =====
    cameraTarget(t, scene, bases, speaker, format, dt) {
      const portrait = format === 'portrait';
      let minX = Infinity, maxX = -Infinity, minY = 0;
      for (const id of scene.chars) {
        const ch = this.chars[id];
        if (!ch || !ch.state || ch.state.hidden || !ch.rig) continue;
        const an = ch.anchors();
        if (Math.abs(an.feet.x) > 1150) continue;
        minX = Math.min(minX, an.feet.x, an.head.x);
        maxX = Math.max(maxX, an.feet.x, an.head.x);
        if (ch.state.y < 0 && ch.state.y > -700) minY = Math.min(minY, ch.state.y);
      }
      if (minX === Infinity) {
        minX = 0;
        maxX = 0;
      }
      minX -= 120;
      maxX += 120;
      const bw = maxX - minX;
      let cx = (minX + maxX) / 2, zoom;
      if (!portrait) {
        zoom = clamp(1720 / (bw + 640), 0.82, 1.3);
      } else {
        zoom = clamp(1000 / (bw + 330), 1.0, 1.55);
        if (speaker && this.chars[speaker] && this.chars[speaker].state && !this.chars[speaker].state.hidden && bw > 300) {
          // دفع خفيف نحو المتكلم مع إبقاء الآخر في الصورة
          cx = lerp(cx, this.chars[speaker].state.x, 0.35);
          zoom *= 1.08;
        }
        // لا نسمح للدفع بإخراج أي شخصية من الإطار
        const vw = 1000 / zoom;
        if (bw <= vw) cx = clamp(cx, maxX - vw / 2, minX + vw / 2);
        else cx = (minX + maxX) / 2;
      }
      const visH = (portrait ? 1777 : 1000) / zoom;
      let cy = portrait ? -0.16 * visH : -0.29 * visH;
      // تنعيم الإطار الأساسي
      if (!this.camSmooth) this.camSmooth = { x: cx, y: cy, zoom };
      else {
        const r = 1 - Math.exp(-dt * 3.2);
        this.camSmooth.x += (cx - this.camSmooth.x) * r;
        this.camSmooth.y += (cy - this.camSmooth.y) * r;
        this.camSmooth.zoom += (zoom - this.camSmooth.zoom) * r;
      }
      let X = this.camSmooth.x, Y = this.camSmooth.y + minY * 0.55, Z = this.camSmooth.zoom, rot = 0;
      // لقطة افتتاحية لكل مشهد (حركة بانورامية)
      const sT = t - scene.start;
      const e = ease.inOut(clamp(sT / 1.7, 0, 1));
      X += (1 - e) * 280 * (scene.index % 2 ? -1 : 1);
      Z *= 1 - 0.1 * (1 - e);
      // نقطة التركيز: رأس المتكلم
      const focusOf = (who) => {
        const ch = who && this.chars[who];
        if (ch && ch.state && !ch.state.hidden) return { x: ch.state.x, y: ch.state.y - 330 * (ch.def.scale || 1) };
        return { x: X, y: -300 };
      };
      // زووم الجمل القوية
      for (const p of this.P.punches) {
        if (t < p.t0 || t > p.t2) continue;
        const w = envelope(t - p.t0, p.t2 - p.t0, 0.16, 0.35);
        const f = focusOf(p.who);
        Z *= 1 + p.amount * w;
        X = lerp(X, f.x, 0.5 * w);
        Y = lerp(Y, f.y + 80, 0.4 * w);
      }
      // أوامر الكاميرا اليدوية
      let manual = null;
      for (const c of this.P.camera) {
        if (c.type === 'shake' || c.t > t || c.t < scene.start) continue;
        manual = c;
      }
      if (manual) {
        const u = t - manual.t;
        const k = ease.outCubic(clamp(u / 0.5, 0, 1));
        const f = focusOf(speaker || scene.chars[0]);
        if (manual.type === 'zoomIn') {
          Z *= 1 + 0.38 * k;
          X = lerp(X, f.x, 0.6 * k);
          Y = lerp(Y, f.y + 60, 0.5 * k);
        } else if (manual.type === 'zoomOut') Z *= 1 - 0.22 * k;
        else if (manual.type === 'panRight') X += 330 * ease.inOut(clamp(u / 1.2, 0, 1));
        else if (manual.type === 'panLeft') X -= 330 * ease.inOut(clamp(u / 1.2, 0, 1));
        else if (manual.type === 'dramatic' && u < manual.dur) {
          const w = envelope(u, manual.dur, 0.18, 0.3);
          Z *= 1 + 0.8 * w;
          X = lerp(X, f.x, w);
          Y = lerp(Y, f.y + 20, w);
          rot = 0.04 * w;
        }
      }
      // اهتزاز الشاشة
      let sx = 0, sy = 0;
      for (const c of this.P.camera) {
        if (c.type !== 'shake' || t < c.t || t > c.t + c.dur) continue;
        const u = (t - c.t) / c.dur;
        const amp = 30 * (c.power || 1) * (1 - u) * (1 - u);
        sx += noise1(t * 45) * amp;
        sy += noise1(t * 45 + 77) * amp;
        rot += noise1(t * 30 + 13) * 0.012 * (c.power || 1) * (1 - u);
      }
      return { x: X + sx, y: Y + sy, zoom: Z, rot };
    }

    // ===== الترجمة كلمة بكلمة =====
    captionState(t, format) {
      const P = this.P;
      let line = null;
      for (let i = P.lines.length - 1; i >= 0; i--) {
        const l = P.lines[i];
        if (t >= l.start - 0.12 && t <= l.end + 0.4) {
          line = l;
          break;
        }
        if (l.end + 0.4 < t - 30) break;
      }
      if (!line || !line.words.length) return null;
      const key = format === 'portrait' ? 'pagesP' : 'pagesL';
      if (!line[key]) line[key] = paginate(line.words, format === 'portrait' ? 3 : 5);
      const pages = line[key];
      let pi = 0;
      for (let i = 0; i < pages.length; i++) if (t >= line.words[pages[i][0]].start - 0.08) pi = i;
      const idxs = pages[pi];
      const words = idxs.map((i) => {
        const w = line.words[i];
        return { text: w.text, emph: w.emph, start: w.start, end: w.end, active: t >= w.start && t < (line.words[i + 1] ? line.words[i + 1].start : w.end + 0.4), past: t >= w.start };
      });
      return { line, page: pi, words, pageStart: line.words[idxs[0]].start, who: line.who };
    }

    transitionAt(t) {
      const P = this.P;
      const D = 0.9;
      if (t < 0.55) return { type: 'iris', phase: 'in', p: smooth(t / 0.55), opening: true };
      if (t > P.duration - 0.7) return { type: 'iris', phase: 'out', p: smooth(clamp((t - (P.duration - 0.7)) / 0.6, 0, 1)), ending: true };
      for (let i = 1; i < P.scenes.length; i++) {
        const T = P.scenes[i].start;
        const type = P.scenes[i].transition || 'wipe';
        if (type === 'cut') continue;
        if (t >= T - D / 2 && t < T) return { type, phase: 'out', p: (t - (T - D / 2)) / (D / 2) };
        if (t >= T && t < T + D / 2) return { type, phase: 'in', p: (t - T) / (D / 2) };
      }
      return null;
    }
  }

  function easeTravel(p, r) {
    // تسارع قصير ثم سرعة ثابتة ثم تباطؤ قصير
    r = clamp(r, 0.05, 0.45);
    const v = 1 / (1 - r);
    if (p < r) return (v * p * p) / (2 * r);
    if (p > 1 - r) {
      const q = 1 - p;
      return 1 - (v * q * q) / (2 * r);
    }
    return v * (p - r / 2);
  }

  function paginate(words, maxWords) {
    const pages = [];
    let cur = [];
    words.forEach((w, i) => {
      cur.push(i);
      const brk = /[،,.!؟?…:]$/.test(w.text);
      if (cur.length >= maxWords || brk) {
        pages.push(cur);
        cur = [];
      }
    });
    if (cur.length) {
      if (cur.length === 1 && pages.length && pages[pages.length - 1].length < maxWords + 1) pages[pages.length - 1].push(cur[0]);
      else pages.push(cur);
    }
    return pages;
  }

  KS.Animator = Animator;
})();
