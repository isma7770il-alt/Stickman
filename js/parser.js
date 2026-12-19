/* قارئ السيناريو العربي: يحوّل النص المكتوب إلى أوامر (مشاهد، جُمل، أصوات، حركات، كاميرا) */
(() => {
  const KS = (window.KS = window.KS || {});
  const A = KS.arabic;

  /*
   صيغة السيناريو (بسيطة جداً):
     # عنوان الفيديو
     [مشهد: مطبخ | انتقال: دائرة]
     [ملابس خطّوط: طاهي]
     خطّوط (سعيد): أهلاً يا *أصدقاء*! {صوت: بوب}
     {حركة: يقفز} {صوت: بوينغ}
     {انتظار: 1}
     راوي: بعد خمس دقائق...
  */

  const toNum = (s) => {
    if (!s) return NaN;
    const w = s.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('٫', '.');
    const m = w.match(/-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  };

  function splitKV(part) {
    const i = part.search(/[:：]/);
    if (i === -1) return { key: part.trim(), val: '' };
    return { key: part.slice(0, i).trim(), val: part.slice(i + 1).trim() };
  }

  // {نوع اسم: قيمة}
  function parseCue(body, warnings, lineNo) {
    const { key, val } = splitKV(body);
    const kn = A.normalize(key);
    const words = kn.split(' ');
    const kind = words[0];
    const who = key.split(/\s+/).slice(1).join(' ').trim() || null;
    const cue = { who, raw: body };
    if (/^(صوت|موثر|مؤثر|sfx)$/.test(kind)) {
      const id = A.matchKey(val, A.SFX);
      if (!id) {
        warnings.push({ line: lineNo, msg: 'لم أتعرف على الصوت "' + val + '" — جرّب: بوب، ووش، بوينغ، تصفيق، ارتطام…' });
        return null;
      }
      return Object.assign(cue, { kind: 'sfx', value: id });
    }
    if (/^(حركه|حركة|فعل)$/.test(kind)) {
      const id = A.matchKey(val, A.ACTIONS);
      if (!id) {
        warnings.push({ line: lineNo, msg: 'لم أتعرف على الحركة "' + val + '" — جرّب: يقفز، يلوح، يمشي يمين، يسقط، يرقص…' });
        return null;
      }
      const nv = A.normalize(val);
      const params = {};
      if (/يمين/.test(nv)) params.side = 1;
      if (/يسار/.test(nv)) params.side = -1;
      if (/عالي|عاليا|جدا|بقوه/.test(nv)) params.high = true;
      const n = toNum(val);
      if (!isNaN(n)) params.num = n;
      return Object.assign(cue, { kind: 'action', value: id, params });
    }
    if (/^(كاميرا|الكاميرا|تصوير)$/.test(kind)) {
      const id = A.matchKey(val, A.CAMERA);
      if (!id) {
        warnings.push({ line: lineNo, msg: 'لم أتعرف على حركة الكاميرا "' + val + '" — جرّب: زووم، اهتزاز، درامي، ابتعاد' });
        return null;
      }
      return Object.assign(cue, { kind: 'camera', value: id });
    }
    if (/^(انتظار|توقف|وقفه|صمت)$/.test(kind)) {
      const n = toNum(val);
      return Object.assign(cue, { kind: 'wait', value: isNaN(n) ? 1 : Math.min(20, Math.max(0, n)) });
    }
    if (/^(حاله|حالة|شعور|تعبير|وجه)$/.test(kind)) {
      const id = A.matchKey(val, A.EMOTIONS);
      if (!id) {
        warnings.push({ line: lineNo, msg: 'لم أتعرف على الشعور "' + val + '"' });
        return null;
      }
      return Object.assign(cue, { kind: 'emotion', value: id });
    }
    if (/^(موسيقي|موسيقى)$/.test(kind)) {
      const id = A.matchKey(val, A.MUSIC) || 'happy';
      return Object.assign(cue, { kind: 'music', value: id });
    }
    if (/^(ملابس|لبس|زي)$/.test(kind)) {
      return Object.assign(cue, { kind: 'outfit', value: parseOutfit(val) });
    }
    if (/^(لافته|لافتة)$/.test(kind)) {
      return Object.assign(cue, { kind: 'outfit', value: { changes: { prop: 'sign', signText: val || 'اشترك!' } } });
    }
    warnings.push({ line: lineNo, msg: 'أمر غير معروف: {' + body + '}' });
    return null;
  }

  // تحويل وصف الملابس إلى تغييرات (اسم طقم جاهز أو قطع منفردة)
  function parseOutfit(val) {
    const O = KS.outfits;
    const n = A.normalize(val);
    let preset = null;
    let rest = val;
    for (const pid in O.PRESETS) {
      const pn = A.normalize(O.PRESETS[pid].name);
      if (n === pn) return { preset: pid, changes: {} };
      if (n.indexOf(pn) === 0) {
        // طقم جاهز + قطع إضافية بعد فاصلة، مثل: «بيجامة، هالات سوداء»
        const cut = val.search(/[،,+]/);
        if (cut === -1) return { preset: pid, changes: {} };
        preset = pid;
        rest = val.slice(cut + 1);
        break;
      }
    }
    const changes = {};
    const parts = rest.split(/[،,+و]\s+|[،,+]/).map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
      const pn = A.normalize(part);
      let best = null;
      for (const cat in O.CATALOG) {
        for (const id in O.CATALOG[cat]) {
          if (id === 'none') continue;
          const nm = A.normalize(O.CATALOG[cat][id]);
          if (pn.indexOf(nm) !== -1 && (!best || nm.length > best.len)) best = { cat, id, len: nm.length };
        }
      }
      if (best) changes[best.cat] = best.id;
      const color = matchColor(pn);
      if (best && color) {
        if (best.cat === 'top') changes.topColor = color;
        if (best.cat === 'hat') changes.hatColor = color;
        if (best.cat === 'shoes') changes.shoeColor = color;
        if (best.cat === 'extra') changes.extraColor = color;
      }
      if (/بدون|نزع|اخلع/.test(pn)) {
        for (const cat in O.CATALOG) if (pn.indexOf(A.normalize(O.CATEGORY_NAMES[cat]).replace('ال', '')) !== -1) changes[cat] = cat === 'shoes' ? 'sneakers' : 'none';
      }
    }
    if (preset) return { preset, changes };
    for (const pid in O.PRESETS) {
      if (n.indexOf(A.normalize(O.PRESETS[pid].name)) !== -1 && !Object.keys(changes).length) return { preset: pid, changes: {} };
    }
    return { changes };
  }

  const COLOR_WORDS = {
    '#e8412c': ['احمر', 'حمراء'], '#ff7b1c': ['برتقالي', 'برتقاليه'], '#ffd23f': ['اصفر', 'صفراء'],
    '#3aa655': ['اخضر', 'خضراء'], '#2b59c3': ['ازرق', 'زرقاء'], '#5b3fc4': ['بنفسجي', 'بنفسجيه'],
    '#ff4fa3': ['وردي', 'ورديه', 'زهري'], '#ffffff': ['ابيض', 'بيضاء'], '#1d1a2e': ['اسود', 'سوداء'],
    '#8a5a2b': ['بني', 'بنيه'], '#20b2aa': ['فيروزي', 'تركواز'],
  };
  function matchColor(pn) {
    for (const c in COLOR_WORDS) for (const w of COLOR_WORDS[c]) if ((' ' + pn + ' ').indexOf(' ' + w) !== -1) return c;
    return null;
  }

  // تقسيم نص الحوار إلى كلمات + أوامر داخلية مرتبطة بموقع الكلمة
  function parseSpeech(text, warnings, lineNo) {
    const words = [];
    const cues = [];
    const re = /\{([^}]*)\}/g;
    let last = 0, m;
    const pushText = (s) => {
      for (const raw of s.split(/\s+/)) {
        if (!raw) continue;
        let w = raw, emph = false;
        if (/\*/.test(w)) {
          emph = true;
          w = w.replace(/\*/g, '');
        }
        if (!w) continue;
        words.push({ text: w, emph });
      }
    };
    // دعم *عبارة من عدة كلمات*
    text = text.replace(/\*([^*]+)\*/g, (all, inner) => inner.split(/\s+/).map((x) => '*' + x + '*').join(' '));
    while ((m = re.exec(text))) {
      pushText(text.slice(last, m.index));
      const cue = parseCue(m[1], warnings, lineNo);
      if (cue) cues.push({ atWord: words.length, cue });
      last = re.lastIndex;
    }
    pushText(text.slice(last));
    return { words, cues };
  }

  function parse(script, roster) {
    const warnings = [];
    const cmds = [];
    let title = '';
    const knownNames = roster.map((c) => ({ id: c.id, n: A.normalize(c.name) }));
    const newChars = [];
    const findChar = (name) => {
      const n = A.normalize(name);
      if (!n) return null;
      for (const k of knownNames) if (k.n === n) return k.id;
      for (const k of knownNames) if (k.n && (n.indexOf(k.n) === 0 || k.n.indexOf(n) === 0)) return k.id;
      return null;
    };
    const ensureChar = (name) => {
      let id = findChar(name);
      if (id) return id;
      if (knownNames.length >= 4) return knownNames[0].id;
      let k = knownNames.length + 1;
      while (knownNames.find((x) => x.id === 'n' + k)) k++;
      id = 'n' + k;
      knownNames.push({ id, n: A.normalize(name) });
      newChars.push({ id, name: name.trim() });
      return id;
    };
    const lines = (script || '').split(/\r?\n/);
    lines.forEach((rawLine, idx) => {
      const lineNo = idx + 1;
      const line = rawLine.trim();
      if (!line || line.startsWith('//')) return;
      if (line.startsWith('#')) {
        if (!title) title = line.replace(/^#+/, '').trim();
        return;
      }
      // توجيهات بين أقواس مربعة
      if (/^\[.*\]$/.test(line)) {
        const body = line.slice(1, -1).trim();
        const parts = body.split(/\s*[|]\s*/);
        const first = splitKV(parts[0]);
        const fk = A.normalize(first.key).split(' ')[0];
        if (/^(مشهد|المشهد|مكان)$/.test(fk)) {
          const scene = { type: 'scene', bg: A.matchKey(first.val, A.BACKGROUNDS) || 'room', line: lineNo };
          if (first.val && !A.matchKey(first.val, A.BACKGROUNDS)) {
            warnings.push({ line: lineNo, msg: 'الخلفية "' + first.val + '" غير موجودة، استخدمت غرفة اليوتيوبر. المتاح: غرفة، مطبخ، حديقة، مدينة، صحراء، مدرسة، شاطئ، شاشة خضراء' });
          }
          for (const p of parts.slice(1)) {
            const kv = splitKV(p);
            const k = A.normalize(kv.key);
            if (/انتقال/.test(k)) scene.transition = A.matchKey(kv.val, A.TRANSITIONS) || 'iris';
            else if (/موسيق/.test(k)) scene.music = A.matchKey(kv.val, A.MUSIC) || 'happy';
            else if (/مده|وقت/.test(k)) scene.minDur = toNum(kv.val);
          }
          cmds.push(scene);
          return;
        }
        if (/^(ملابس|لبس|زي)$/.test(fk)) {
          const who = first.key.split(/\s+/).slice(1).join(' ');
          if (!who) {
            warnings.push({ line: lineNo, msg: 'اكتب اسم الشخصية بعد كلمة ملابس، مثل: [ملابس خطّوط: طاهي]' });
            return;
          }
          cmds.push({ type: 'outfit', who: ensureChar(who), value: parseOutfit(first.val), line: lineNo });
          return;
        }
        if (/^(لافته|لافتة)$/.test(fk)) {
          const who = first.key.split(/\s+/).slice(1).join(' ');
          cmds.push({ type: 'outfit', who: who ? ensureChar(who) : null, value: { changes: { prop: 'sign', signText: first.val || 'اشترك!' } }, line: lineNo });
          return;
        }
        if (/^(موسيقي|موسيقى)$/.test(fk)) {
          cmds.push({ type: 'cue', cues: [{ atWord: 0, cue: { kind: 'music', value: A.matchKey(first.val, A.MUSIC) || 'happy' } }], line: lineNo });
          return;
        }
        if (/^(عنوان)$/.test(fk)) {
          title = first.val;
          return;
        }
        warnings.push({ line: lineNo, msg: 'توجيه غير معروف: ' + line });
        return;
      }
      // سطر أوامر فقط {..} {..}
      const stripped = line.replace(/\{[^}]*\}/g, '').trim();
      if (!stripped && /\{/.test(line)) {
        const { cues } = parseSpeech(line, warnings, lineNo);
        const resolved = cues.map((c) => {
          if (c.cue.who) c.cue.whoId = ensureChar(c.cue.who);
          return c;
        });
        cmds.push({ type: 'cue', cues: resolved, line: lineNo });
        return;
      }
      // حوار: الاسم (الشعور): النص
      const m = line.match(/^([^:：(){}\[\]]{1,30}?)\s*(?:\(([^)]*)\))?\s*[:：]\s*(.*)$/);
      if (m && m[3] !== undefined) {
        const name = m[1].trim();
        const nn = A.normalize(name);
        const text = m[3];
        const { words, cues } = parseSpeech(text, warnings, lineNo);
        cues.forEach((c) => {
          if (c.cue.who) c.cue.whoId = ensureChar(c.cue.who);
        });
        if (/^(راوي|الراوي|سرد|نص|تعليق)$/.test(nn)) {
          cmds.push({ type: 'narrate', words, cues, line: lineNo });
          return;
        }
        let emotion = null;
        if (m[2]) {
          emotion = A.matchKey(m[2], A.EMOTIONS);
          if (!emotion) warnings.push({ line: lineNo, msg: 'لم أتعرف على الشعور "' + m[2] + '" — جرّب: سعيد، حزين، غاضب، مصدوم، يفكر، يضحك…' });
        }
        if (!emotion) {
          // تخمين الشعور من علامات الترقيم
          if (/[!]{2,}|؟!|!؟/.test(text)) emotion = 'shocked';
          else if (/هه+|ها ها/.test(text)) emotion = 'laughing';
          else emotion = 'neutral';
        }
        if (!words.length && !cues.length) return;
        cmds.push({ type: 'say', who: ensureChar(name), emotion, words, cues, line: lineNo });
        return;
      }
      // نص حر بدون اسم = راوي
      const { words, cues } = parseSpeech(line, warnings, lineNo);
      if (words.length || cues.length) cmds.push({ type: 'narrate', words, cues, line: lineNo });
    });
    return { title, cmds, warnings, newChars };
  }

  KS.parser = { parse, parseOutfit };
})();
