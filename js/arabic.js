/* معالجة النص العربي: التطبيع، الكلمات المفتاحية، توقيت الكلام، أشكال الفم (Visemes) */
(() => {
  const KS = (window.KS = window.KS || {});

  const TASHKEEL = /[\u064B-\u065F\u0670\u0640]/g;

  function stripTashkeel(s) {
    return (s || '').replace(TASHKEEL, '');
  }

  // توحيد الحروف حتى تتطابق الأسماء مهما اختلفت طريقة الكتابة
  function normalize(s) {
    return stripTashkeel(s || '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[^\u0621-\u064A0-9a-zA-Z\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  // قاموس: معرّف ← كلمات عربية بديلة
  function makeDict(obj) {
    const list = [];
    for (const id in obj) {
      for (const alias of obj[id]) list.push({ id, alias: normalize(alias) });
    }
    list.sort((a, b) => b.alias.length - a.alias.length);
    return list;
  }
  function matchKey(text, dict) {
    const n = ' ' + normalize(text) + ' ';
    for (const e of dict) {
      if (n.indexOf(e.alias) !== -1) return e.id;
    }
    return null;
  }

  const EMOTIONS = makeDict({
    happy: ['سعيد', 'سعيده', 'فرحان', 'فرحانه', 'مبسوط', 'مبسوطه', 'فرح'],
    sad: ['حزين', 'حزينه', 'زعلان', 'زعلانه', 'يبكي', 'باكي'],
    angry: ['غاضب', 'غاضبه', 'معصب', 'معصبه', 'عصبي', 'زعلان جدا'],
    shocked: ['مصدوم', 'مصدومه', 'مندهش', 'مندهشه', 'متفاجئ', 'متفاجئه', 'مستغرب', 'صدمه'],
    thinking: ['يفكر', 'تفكر', 'محتار', 'محتاره', 'مفكر', 'متردد'],
    laughing: ['يضحك', 'تضحك', 'ضاحك', 'ضحك', 'يقهقه'],
    scared: ['خائف', 'خايف', 'خايفه', 'خائفه', 'مرعوب', 'مرعوبه', 'مذعور'],
    sly: ['ماكر', 'ماكره', 'خبيث', 'خبيثه', 'واثق', 'مغرور'],
    embarrassed: ['محرج', 'محرجه', 'مستحي', 'خجلان', 'خجول'],
    excited: ['متحمس', 'متحمسه', 'حماس', 'متشوق'],
    dizzy: ['دايخ', 'دايخه', 'دائخ', 'مدوخ', 'مدوخه', 'مصاب'],
    neutral: ['عادي', 'هادئ', 'هادي', 'طبيعي'],
  });

  const EMOTION_NAMES = {
    neutral: 'عادي', happy: 'سعيد', sad: 'حزين', angry: 'غاضب', shocked: 'مصدوم',
    thinking: 'يفكر', laughing: 'يضحك', scared: 'خائف', sly: 'ماكر',
    embarrassed: 'محرج', excited: 'متحمس', dizzy: 'دايخ',
  };

  const SFX = makeDict({
    pop: ['بوب', 'فرقعه'],
    whoosh: ['ووش', 'وووش', 'هواء', 'سرعه'],
    boing: ['بوينغ', 'بوينج', 'نطه', 'زنبرك'],
    applause: ['تصفيق', 'تصفيق جمهور'],
    ding: ['دينغ', 'دينق', 'جرس', 'تنبيه'],
    impact: ['ارتطام', 'طاخ', 'بوم', 'ضربه', 'اصطدام'],
    crickets: ['صراصير', 'صرصور', 'صمت محرج'],
    slideUp: ['صفاره صاعده', 'صاعد'],
    slideDown: ['صفاره نازله', 'تزحلق', 'نازل'],
    drumroll: ['طبول', 'طبل', 'قرع طبول'],
    rimshot: ['بادم تس', 'نكته', 'باداتس'],
    fail: ['فشل', 'ترومبون', 'خيبه'],
    sparkle: ['لمعه', 'سحر', 'بريق'],
    laugh: ['ضحكات', 'جمهور يضحك', 'ضحك الجمهور'],
    scratch: ['خدش', 'توقف مفاجئ', 'اسطوانه'],
    honk: ['زمور', 'بوق', 'بيب'],
    slap: ['صفعه', 'كف'],
    clap: ['تصفيقه', 'صفقه'],
  });

  const SFX_NAMES = {
    pop: 'بوب', whoosh: 'ووش', boing: 'بوينغ', applause: 'تصفيق', ding: 'دينغ',
    impact: 'ارتطام', crickets: 'صراصير', slideUp: 'صفارة صاعدة', slideDown: 'صفارة نازلة',
    drumroll: 'طبول', rimshot: 'بادم تس', fail: 'فشل', sparkle: 'لمعة', laugh: 'ضحكات',
    scratch: 'خدش', honk: 'زمور', slap: 'صفعة', clap: 'صفقة',
  };

  // الموسيقى الخلفية ملغاة؛ نُبقي القاموس فقط حتى تُقرأ السيناريوهات القديمة بلا أخطاء
  const MUSIC = makeDict({
    happy: ['مرحه', 'سعيده', 'فرح'],
    suspense: ['تشويق', 'توتر', 'غموض'],
    calm: ['هادئه', 'هاديه', 'رومانسيه'],
    silly: ['مضحكه', 'سخيفه', 'كوميديه', 'هبله'],
    epic: ['حماسيه', 'ملحميه', 'قويه', 'بطوليه'],
    none: ['بدون', 'ايقاف', 'توقف', 'صمت'],
  });

  const ACTIONS = makeDict({
    wave: ['يلوح', 'تلوح', 'تلويح', 'يسلم'],
    point: ['يشير', 'تشير', 'اشاره'],
    clap: ['يصفق', 'تصفق'],
    jump: ['يقفز', 'تقفز', 'ينط', 'قفزه'],
    fly: ['يطير', 'تطير', 'ينطلق'],
    land: ['يهبط', 'تهبط', 'ينزل من السماء', 'يسقط من السماء'],
    fall: ['يسقط', 'تسقط', 'يطيح', 'تطيح', 'يقع', 'تقع', 'يتعثر'],
    walk: ['يمشي', 'تمشي', 'يتحرك'],
    run: ['يركض', 'تركض', 'يجري'],
    enter: ['يدخل', 'تدخل', 'يظهر', 'تظهر'],
    exit: ['يخرج', 'تخرج', 'يختفي', 'يغادر'],
    dance: ['يرقص', 'ترقص', 'رقص'],
    spin: ['يدور', 'تدور', 'يلف'],
    shiver: ['يرتجف', 'ترتجف', 'يرتعش'],
    shrug: ['يهز كتفيه', 'لا اعرف', 'يحتار'],
    facepalm: ['يضرب جبهته', 'يضع يده على وجهه', 'فيس بالم'],
    bow: ['ينحني', 'تنحني', 'انحناءه'],
    turn: ['يلتفت', 'تلتفت', 'يستدير'],
  });
  const ACTION_NAMES = {
    wave: 'يلوح', point: 'يشير', clap: 'يصفق', jump: 'يقفز', fly: 'يطير', land: 'يهبط',
    fall: 'يسقط', walk: 'يمشي يمين', run: 'يركض يسار', enter: 'يدخل', exit: 'يخرج',
    dance: 'يرقص', spin: 'يدور', shiver: 'يرتجف', shrug: 'يهز كتفيه', facepalm: 'يضرب جبهته',
    bow: 'ينحني', turn: 'يلتفت',
  };

  const CAMERA = makeDict({
    dramatic: ['درامي', 'دراما'],
    zoomIn: ['زووم', 'تقريب', 'قريب', 'اقتراب'],
    zoomOut: ['ابتعاد', 'تبعيد', 'بعيد', 'واسع'],
    shake: ['اهتزاز', 'هزه', 'زلزال'],
    panRight: ['يمين'],
    panLeft: ['يسار'],
    auto: ['تلقائي', 'عادي'],
  });
  const CAMERA_NAMES = { zoomIn: 'زووم', zoomOut: 'ابتعاد', shake: 'اهتزاز', dramatic: 'درامي', panRight: 'يمين', panLeft: 'يسار', auto: 'تلقائي' };

  const TRANSITIONS = makeDict({
    iris: ['دائره', 'دايره', 'عدسه'],
    wipe: ['انزلاق', 'سحب', 'مسح'],
    fade: ['تلاشي', 'تلاش', 'اختفاء'],
    flash: ['وميض', 'فلاش'],
    cut: ['بدون', 'قطع', 'مباشر'],
  });
  const TRANSITION_NAMES = { iris: 'دائرة', wipe: 'انزلاق', fade: 'تلاشي', flash: 'وميض', cut: 'بدون' };

  const BACKGROUNDS = makeDict({
    room: ['غرفه يوتيوبر', 'غرفه', 'استوديو', 'يوتيوبر', 'بيت'],
    kitchen: ['مطبخ'],
    park: ['حديقه', 'منتزه', 'حقل'],
    city: ['مدينه', 'شارع', 'ليل'],
    desert: ['صحراء', 'رمال'],
    classroom: ['مدرسه', 'فصل', 'فصل دراسي'],
    beach: ['شاطي', 'بحر', 'شط', 'ساحل'],
    green: ['شاشه خضراء', 'اخضر', 'كروما'],
  });
  const BACKGROUND_NAMES = {
    room: 'غرفة يوتيوبر', kitchen: 'مطبخ', park: 'حديقة', city: 'مدينة ليلاً',
    desert: 'صحراء', classroom: 'مدرسة', beach: 'شاطئ', green: 'شاشة خضراء',
  };

  // ===== توقيت الكلام وأشكال الفم =====
  const CLOSED = 'مبف';
  const ROUND = 'وؤ';
  const WIDE_V = 'يىئ';
  const OPEN_V = 'اآأإء';
  const TEETH = 'سشصزثذتطضظجتك';
  const isArabicLetter = (c) => /[\u0621-\u064A]/.test(c);
  const isVowelLetter = (c) => 'اآأإىوي'.indexOf(c) !== -1;

  function consonantViseme(c) {
    if (CLOSED.indexOf(c) !== -1) return 'closed';
    if (ROUND.indexOf(c) !== -1) return 'o';
    if (WIDE_V.indexOf(c) !== -1) return 'wide';
    if (OPEN_V.indexOf(c) !== -1) return 'open';
    if (TEETH.indexOf(c) !== -1) return 'wide';
    if ('هةعحغخق'.indexOf(c) !== -1) return 'open';
    return 'mid';
  }

  // تقسيم الكلمة إلى مقاطع صوتية تقريبية مع شكل الفم لكل مقطع
  function syllables(word) {
    const raw = stripTashkeel(word);
    const letters = [];
    for (const c of raw) if (isArabicLetter(c) || /[a-zA-Z0-9]/.test(c)) letters.push(c);
    if (!letters.length) return [];
    // حروف لاتينية/أرقام: نعاملها كمقاطع بسيطة
    if (!isArabicLetter(letters[0]) && letters.every((c) => !isArabicLetter(c))) {
      const n = Math.max(1, Math.round(letters.length / 2.5));
      const out = [];
      for (let i = 0; i < n; i++) out.push({ start: 'mid', vowel: ['open', 'wide', 'o', 'mid'][i % 4], weight: 1 });
      return out;
    }
    const segs = [];
    let i = 0;
    while (i < letters.length) {
      const c = letters[i];
      if (isVowelLetter(c) && segs.length && i > 0 && c !== 'أ' && c !== 'إ' && c !== 'آ') {
        const s = segs[segs.length - 1];
        s.weight += 0.55;
        s.vowel = c === 'و' ? 'o' : c === 'ي' || c === 'ى' ? (c === 'ى' ? 'open' : 'wide') : 'open';
        i++;
        continue;
      }
      const seg = { first: c, start: consonantViseme(c), vowel: null, weight: 1, cons: 1 };
      if (i + 1 < letters.length && isVowelLetter(letters[i + 1]) && 'أإآ'.indexOf(letters[i + 1]) === -1) {
        const v = letters[i + 1];
        seg.vowel = v === 'و' ? 'o' : v === 'ي' ? 'wide' : 'open';
        seg.weight += 0.55;
        i += 2;
      } else {
        i += 1;
      }
      segs.push(seg);
    }
    // دمج الحروف الساكنة المتتالية حتى لا يتحرك الفم بسرعة غير طبيعية
    const merged = [];
    for (const s of segs) {
      const prev = merged[merged.length - 1];
      if (prev && !prev.vowel && !s.vowel && prev.cons < 2) {
        prev.cons++;
        prev.weight += 0.45;
        continue;
      }
      merged.push(s);
    }
    const cycle = ['open', 'mid', 'open', 'wide'];
    merged.forEach((s, k) => {
      if (!s.vowel) {
        const v = s.start === 'closed' ? 'mid' : s.start;
        s.vowel = v === 'mid' ? cycle[k % cycle.length] : v;
      }
    });
    return merged.map((s) => ({ start: s.start, vowel: s.vowel, weight: s.weight }));
  }

  function wordLetterCount(word) {
    let n = 0;
    for (const c of stripTashkeel(word)) if (isArabicLetter(c) || /[a-zA-Z0-9]/.test(c)) n++;
    return n;
  }

  function trailingPause(word) {
    if (/(\.\.\.|…)$/.test(word)) return 0.45;
    if (/[!؟?]+$/.test(word)) return 0.22;
    if (/[.]$/.test(word)) return 0.28;
    if (/[،,;؛:]$/.test(word)) return 0.16;
    return 0;
  }

  // مدة نطق الكلمة بالثواني (تقديرية وطبيعية للكلام العربي)
  function wordDuration(word, speed) {
    const n = wordLetterCount(word);
    if (!n) return 0.12 / speed;
    return (0.11 + 0.072 * n) / speed;
  }

  KS.arabic = {
    normalize, stripTashkeel, matchKey, syllables, wordDuration, trailingPause, wordLetterCount,
    EMOTIONS, EMOTION_NAMES, SFX, SFX_NAMES, MUSIC, ACTIONS, ACTION_NAMES,
    CAMERA, CAMERA_NAMES, TRANSITIONS, TRANSITION_NAMES, BACKGROUNDS, BACKGROUND_NAMES,
  };
})();
