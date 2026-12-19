/* بناء الخط الزمني: توقيت كل كلمة وشكل فم وحركة وصوت وكاميرا */
(() => {
  const KS = (window.KS = window.KS || {});
  const A = KS.arabic;
  const { clamp } = KS.util;

  const ACTION_DUR = {
    wave: 1.6, point: 1.3, clap: 1.6, jump: 1.1, fly: 1.3, land: 2.4, fall: 3.0, dance: 3.2,
    spin: 0.9, shiver: 1.5, shrug: 1.3, facepalm: 1.9, bow: 1.5, turn: 0.45,
  };
  const SFX_ADVANCE = {
    applause: 1.2, crickets: 1.4, drumroll: 1.6, fail: 1.4, laugh: 1.2, rimshot: 0.8, ding: 0.5,
  };
  const OFFSTAGE = 1350;
  const WALK_SPEED = 230, RUN_SPEED = 560, ENTER_SPEED = 470;

  function slotsFor(n) {
    if (n <= 1) return [0];
    if (n === 2) return [270, -270];
    if (n === 3) return [380, 0, -380];
    return [500, 170, -170, -500];
  }

  // أشكال الفم والمقاطع الصوتية لكلمة واحدة
  function wordPhonemes(word, t0, t1, out, syl, q, ex) {
    const ss = A.syllables(word.text);
    if (!ss.length) return;
    const W = ss.reduce((a, s) => a + s.weight, 0);
    let t = t0;
    const dur = t1 - t0;
    ss.forEach((s, i) => {
      const d = (dur * s.weight) / W;
      if (s.start === 'closed') {
        out.push({ t0: t, t1: t + d * 0.3, v: 'closed' });
        out.push({ t0: t + d * 0.3, t1: t + d * 0.92, v: s.vowel });
      } else {
        out.push({ t0: t, t1: t + d * 0.9, v: s.vowel });
      }
      syl.push({ t, dur: d * 0.92, v: s.vowel, q: q && i === ss.length - 1, ex, emph: word.emph, first: i === 0 });
      t += d;
    });
  }

  function build(parsed, rosterIn, settings, voice) {
    const speed = clamp(settings.speed || 1, 0.5, 2);
    const autoSfx = settings.autoSfx !== false;
    const autoCam = settings.autoCamera !== false;
    const cmds = parsed.cmds.slice();
    const roster = rosterIn.slice();

    // شخصيات جديدة ظهرت في السيناريو
    for (const nc of parsed.newChars || []) {
      if (!roster.find((r) => r.id === nc.id)) {
        const base = KS.util.deepCopy(KS.character.DEFAULT_CHARACTERS[roster.length % 2]);
        const palette = ['#3aa655', '#5b3fc4', '#20b2aa', '#ff4fa3'];
        base.id = nc.id;
        base.name = nc.name;
        base.hair = ['bun', 'mohawk', 'long', 'spikes'][roster.length % 4];
        base.hairColor = ['#2a1a10', '#e8412c', '#5a3a1a', '#ffd23f'][roster.length % 4];
        base.pitch = 160 + (roster.length * 47) % 180;
        base.scale = 0.92;
        base.outfit.top = 'tshirt';
        base.outfit.topColor = palette[roster.length % palette.length];
        base.outfit.glasses = 'none';
        base.capColor = ['#4cc9f0', '#ff8ad8', '#ffe14d', '#b39dff'][roster.length % 4];
        base.auto = true;
        roster.push(base);
      }
    }
    const charIds = roster.map((r) => r.id);
    const mainId = charIds[0];

    // ===== المرور الأول: تقسيم الأوامر إلى مشاهد =====
    if (!cmds.length || cmds[0].type !== 'scene') cmds.unshift({ type: 'scene', bg: 'room', transition: 'iris', implicit: true });
    const sceneGroups = [];
    for (const c of cmds) {
      if (c.type === 'scene') sceneGroups.push({ cmd: c, items: [] });
      else sceneGroups[sceneGroups.length - 1].items.push(c);
    }
    // حذف المشهد الضمني الفارغ إن تبعه مشهد حقيقي
    if (sceneGroups.length > 1 && sceneGroups[0].cmd.implicit && !sceneGroups[0].items.length) sceneGroups.shift();

    const whoOf = (cue, fallback) => cue.whoId || fallback;

    const P = {
      title: parsed.title || '',
      scenes: [], lines: [], actions: [], sfx: [], camera: [], punches: [], fx: [],
      emotions: {}, outfits: {}, turns: {}, chars: roster, duration: 0,
    };
    charIds.forEach((id) => {
      P.emotions[id] = [];
      P.outfits[id] = [{ t: -1, outfit: roster.find((r) => r.id === id).outfit }];
      P.turns[id] = [];
    });

    let t = 0;
    let lineIndex = 0;
    const aligned = voice && voice.aligned ? voice.aligned : null;

    const addSfx = (time, id, gain) => P.sfx.push({ t: time, id, gain: gain || 1 });
    const addShake = (time, power) => P.camera.push({ t: time, type: 'shake', dur: 0.5, power: power || 1 });

    sceneGroups.forEach((g, si) => {
      const sc = g.cmd;
      // من يظهر في هذا المشهد؟ (بترتيب الظهور)
      const present = [];
      const note = (id) => {
        if (id && present.indexOf(id) === -1 && charIds.indexOf(id) !== -1) present.push(id);
      };
      for (const it of g.items) {
        if (it.type === 'say') note(it.who);
        if (it.type === 'outfit') note(it.who || mainId);
        for (const c of it.cues || []) {
          if (c.cue.kind === 'action' || c.cue.kind === 'emotion' || c.cue.kind === 'outfit') note(whoOf(c.cue, it.who || present[0] || mainId));
        }
      }
      if (!present.length) present.push(mainId);
      const slotX = slotsFor(present.length);
      const scene = {
        index: si, start: t, end: 0, bg: sc.bg || 'room', transition: sc.transition || (si === 0 ? 'iris' : 'wipe'),
        chars: present.slice(), slots: {}, state: {}, startState: {},
      };
      present.forEach((id, i) => {
        scene.slots[id] = slotX[i];
        scene.state[id] = { x: slotX[i], where: 'stage' };
      });
      // من يبدأ المشهد خارج الشاشة (أول حركة له "يدخل")
      for (const it of g.items) {
        for (const c of it.cues || []) {
          if (c.cue.kind !== 'action') continue;
          const who = whoOf(c.cue, it.who || present[0]);
          if (scene.startState[who]) continue;
          if (c.cue.value === 'enter') {
            const side = scene.slots[who] >= 0 ? 1 : -1;
            scene.state[who] = { x: side * OFFSTAGE, where: 'off' };
          }
          if (c.cue.value === 'land') scene.state[who] = { x: scene.slots[who], where: 'sky' };
          scene.startState[who] = true;
        }
        if (it.type === 'say' && !scene.startState[it.who]) scene.startState[it.who] = true;
      }
      scene.startState = {};
      present.forEach((id) => (scene.startState[id] = Object.assign({}, scene.state[id])));
      P.scenes.push(scene);

      t += si === 0 ? 0.7 : 0.55;

      // تنفيذ أمر داخلي/مستقل في لحظة معينة، وإرجاع المدة التي يستهلكها
      const runCue = (cue, time, defaultWho) => {
        const who = whoOf(cue, defaultWho || present[0]);
        switch (cue.kind) {
          case 'sfx':
            addSfx(time, cue.value);
            if (cue.value === 'impact' && autoCam) addShake(time, 1);
            return Math.min(SFX_ADVANCE[cue.value] || 0.45, 1.6);
          case 'camera':
            if (cue.value === 'shake') addShake(time, 1.2);
            else P.camera.push({ t: time, type: cue.value, dur: cue.value === 'dramatic' ? 1.6 : 0 });
            if (cue.value === 'dramatic' && autoSfx) addSfx(time, 'whoosh', 0.8);
            return cue.value === 'dramatic' ? 0.6 : 0;
          case 'wait':
            return cue.value;
          case 'music':
            // الموسيقى الخلفية ملغاة: نتجاهل الأمر في السيناريوهات القديمة
            return 0;
          case 'emotion':
            P.emotions[who].push({ start: time, end: time + 30, emotion: cue.value, sticky: true });
            return 0.2;
          case 'outfit': {
            const prev = currentOutfit(who, time);
            let o = cue.value.preset ? KS.outfits.applyPreset(prev, cue.value.preset) : Object.assign({}, prev);
            o = Object.assign(o, cue.value.changes || {});
            P.outfits[who].push({ t: time + 0.18, outfit: o });
            P.fx.push({ t: time, type: 'poof', who, dur: 0.7 });
            if (autoSfx) addSfx(time, 'pop');
            return 0.6;
          }
          case 'action':
            return runAction(who, cue.value, cue.params || {}, time);
        }
        return 0;
      };

      const currentOutfit = (who, time) => {
        const list = P.outfits[who];
        let o = list[0].outfit;
        for (const e of list) if (e.t <= time) o = e.outfit;
        return o;
      };

      const runAction = (who, type, params, time) => {
        const st = scene.state[who];
        if (!st) return 0;
        let dur = ACTION_DUR[type] || 1.2;
        const a = { who, type, start: time, dur, params, scene: si, x0: st.x, x1: st.x };
        if (type === 'walk' || type === 'run') {
          const sp = type === 'run' ? RUN_SPEED : WALK_SPEED;
          let side = params.side;
          if (!side) side = st.x > 0 ? -1 : 1;
          const secs = !isNaN(params.num) && params.num > 0 ? clamp(params.num, 0.4, 8) : type === 'run' ? 1.2 : 1.4;
          const x1 = clamp(st.x + side * sp * secs, -950, 950);
          dur = Math.max(0.3, Math.abs(x1 - st.x) / sp);
          a.x1 = x1;
          st.x = x1;
        } else if (type === 'enter') {
          const slot = scene.slots[who];
          const side = params.side || (slot >= 0 ? 1 : -1);
          if (st.where !== 'off') {
            st.x = side * OFFSTAGE;
          }
          a.x0 = side * OFFSTAGE;
          a.x1 = slot;
          dur = Math.abs(a.x1 - a.x0) / ENTER_SPEED;
          st.x = slot;
          st.where = 'stage';
          if (autoSfx) addSfx(time, 'whoosh', 0.6);
        } else if (type === 'exit') {
          const side = params.side || (st.x >= 0 ? 1 : -1);
          a.x1 = side * OFFSTAGE;
          dur = Math.abs(a.x1 - a.x0) / ENTER_SPEED;
          st.x = a.x1;
          st.where = 'off';
          if (autoSfx) addSfx(time, 'whoosh', 0.6);
        } else if (type === 'jump') {
          if (params.high) dur = 1.45;
          if (autoSfx) addSfx(time + 0.2, 'boing');
        } else if (type === 'fly') {
          st.where = 'sky';
          if (autoSfx) addSfx(time + 0.25, 'whoosh', 1.1);
        } else if (type === 'land') {
          st.where = 'stage';
          if (autoSfx) {
            addSfx(time, 'slideDown', 0.8);
            addSfx(time + 0.45, 'impact', 1.2);
          }
          if (autoCam) addShake(time + 0.45, 1.6);
          P.fx.push({ t: time + 0.45, type: 'impact', who, dur: 0.9, text: 'طاخ!' });
        } else if (type === 'fall') {
          if (!isNaN(params.num) && params.num > 0) dur = clamp(params.num, 1.2, 12) + 1.0;
          if (autoSfx) {
            addSfx(time, 'slideDown', 0.7);
            addSfx(time + 0.55, 'impact');
          }
          if (autoCam) addShake(time + 0.55, 1.2);
          P.fx.push({ t: time + 0.55, type: 'impact', who, dur: 0.9, text: 'بوم!' });
        } else if (type === 'dance' || type === 'shiver') {
          if (!isNaN(params.num) && params.num > 0) dur = clamp(params.num, 0.5, 15);
        } else if (type === 'spin') {
          if (autoSfx) addSfx(time, 'whoosh', 0.7);
        } else if (type === 'facepalm') {
          if (autoSfx) addSfx(time + 0.35, 'slap', 0.8);
        } else if (type === 'clap') {
          if (autoSfx) for (let i = 0; i < 4; i++) addSfx(time + 0.25 + i * 0.3, 'clap', 0.8);
        } else if (type === 'turn') {
          P.turns[who].push(time + 0.2);
        }
        a.dur = dur;
        P.actions.push(a);
        // بعض الحركات تستمر بصرياً بينما يكمل السيناريو (مثل الاستلقاء بعد السقوط)
        if (type === 'fall') return Math.min(dur, 2.0);
        if (type === 'land') return 1.35;
        return dur;
      };

      for (const it of g.items) {
        if (it.type === 'outfit') {
          const who = it.who || mainId;
          const prev = currentOutfit(who, t);
          let o = it.value.preset ? KS.outfits.applyPreset(prev, it.value.preset) : Object.assign({}, prev);
          o = Object.assign(o, it.value.changes || {});
          const atStart = t <= scene.start + 0.75;
          P.outfits[who].push({ t: atStart ? scene.start - 0.01 : t + 0.18, outfit: o });
          if (!atStart) {
            P.fx.push({ t, type: 'poof', who, dur: 0.7 });
            if (autoSfx) addSfx(t, 'pop');
            t += 0.6;
          }
          continue;
        }
        if (it.type === 'cue') {
          // الأوامر في السطر الواحد تبدأ معاً، و«انتظار» يؤخّر ما بعده بالترتيب
          let cur = t, end = t;
          for (const c of it.cues) {
            const adv = runCue(c.cue, cur, present[0]);
            if (c.cue.kind === 'wait') {
              cur += adv;
              end = Math.max(end, cur);
            } else end = Math.max(end, cur + adv);
          }
          t = end;
          continue;
        }
        if (it.type === 'say' || it.type === 'narrate') {
          const who = it.type === 'say' ? it.who : null;
          const isQ = it.words.length && /[؟?]/.test(it.words[it.words.length - 1].text);
          const isEx = it.words.some((w) => /!/.test(w.text));
          let lineStart = t + (it.emotion === 'shocked' ? 0.2 : 0);
          const words = [];
          const al = aligned && who ? aligned[lineIndex] : null;
          if (al && al.length === it.words.length) {
            it.words.forEach((w, i) => words.push({ text: w.text, emph: w.emph, start: al[i].start, end: al[i].end }));
            lineStart = words.length ? words[0].start : t;
          } else {
            let wt = lineStart;
            it.words.forEach((w) => {
              const d = A.wordDuration(w.text, speed) * (w.emph ? 1.15 : 1);
              words.push({ text: w.text, emph: w.emph, start: wt, end: wt + d });
              wt += d + A.trailingPause(w.text) / speed + 0.035;
            });
          }
          if (who) lineIndex++;
          const lineEnd = words.length ? words[words.length - 1].end : lineStart + 0.3;
          const line = {
            id: P.lines.length, who, emotion: it.emotion || 'neutral', start: lineStart, end: lineEnd,
            words, visemes: [], syl: [], scene: si, q: isQ, ex: isEx, narrate: !who,
          };
          if (who) {
            words.forEach((w, i) => wordPhonemes(w, w.start, w.end, line.visemes, line.syl, isQ && i === words.length - 1, isEx));
            P.emotions[who].push({ start: lineStart - 0.15, end: lineEnd + 1.4, emotion: line.emotion });
          }
          P.lines.push(line);
          // الأوامر داخل الجملة تحدث عند كلماتها
          for (const c of it.cues || []) {
            const at = c.atWord < words.length ? words[c.atWord].start : lineEnd;
            runCue(c.cue, at, who || present[0]);
          }
          // زووم تلقائي على الجمل المضحكة/القوية
          if (autoCam && who && words.length) {
            const strong = ['shocked', 'angry', 'excited', 'laughing'].indexOf(line.emotion) !== -1;
            const emphIdx = words.findIndex((w) => w.emph);
            if (emphIdx !== -1) {
              P.punches.push({ t0: words[emphIdx].start - 0.05, t2: lineEnd + 0.35, amount: 0.2, who });
            } else if (strong || /!/.test(words[words.length - 1].text)) {
              const k = Math.max(0, words.length - 2);
              P.punches.push({ t0: strong ? lineStart : words[k].start, t2: lineEnd + 0.3, amount: strong ? 0.26 : 0.16, who });
            }
          }
          t = Math.max(t, lineEnd) + 0.32 / speed;
          continue;
        }
      }
      if (sc.minDur && t - scene.start < sc.minDur) t = scene.start + sc.minDur;
      t += 0.5;
      scene.end = t;
    });

    // الانتهاء
    const last = P.scenes[P.scenes.length - 1];
    if (voice && voice.duration && voice.duration + 0.6 > last.end) last.end = voice.duration + 0.6;
    last.end += 0.8;
    P.duration = last.end;
    P.lines.sort((a, b) => a.start - b.start);
    P.sfx.sort((a, b) => a.t - b.t);
    P.actions.sort((a, b) => a.start - b.start);
    for (const id in P.emotions) P.emotions[id].sort((a, b) => a.start - b.start);
    for (const id in P.outfits) P.outfits[id].sort((a, b) => a.t - b.t);
    return P;
  }

  KS.timeline = { build, ACTION_DUR, OFFSTAGE };
})();
