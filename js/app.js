/* المتحكم الرئيسي: الحالة، إعادة البناء، التشغيل، العرض النظيف، رفع الصوت، التصدير */
(() => {
  const KS = window.KS;
  const { clamp, fmtTime, deepCopy, store } = KS.util;
  const $ = (id) => document.getElementById(id);
  const STORE_KEY = 'khattout.studio.v1';

  // ===== الحالة الافتراضية =====
  const DEFAULTS = {
    script: KS.DEMO_SCRIPT,
    chars: deepCopy(KS.character.DEFAULT_CHARACTERS),
    settings: {
      format: 'landscape',
      voiceMode: 'none', // 'file' بعد رفع ملف صوتي، وإلا صامت
      speed: 1,
      vol: { sfx: 0.8, voice: 1 },
      autoSfx: true,
      autoCamera: true,
      captions: { on: true, style: 'viral', size: 1, pos: 'bottom', speakerColors: true },
      comicWords: true,
      showTitle: true,
      titleText: '',
      watermark: '',
      tab: 'script',
    },
  };

  // الموسيقى الخلفية ملغاة: نحذف أوامرها من السيناريوهات المحفوظة سابقاً
  function stripMusic(text) {
    return text
      .replace(/[ \t]*\|[ \t]*موسيق[ىي][ \t]*:[^|\]\n]*?(?=[ \t]*[|\]])/g, '')
      .replace(/^[ \t]*\[[ \t]*موسيق[ىي][ \t]*:[^\]\n]*\][ \t]*\n?/gm, '')
      .replace(/[ \t]*\{[ \t]*موسيق[ىي][ \t]*:[^}\n]*\}/g, '')
      .replace(/^[ \t]+(?=\{)/gm, '');
  }

  function merge(base, saved) {
    if (!saved || typeof saved !== 'object') return deepCopy(base);
    const out = deepCopy(base);
    if (typeof saved.script === 'string') out.script = stripMusic(saved.script);
    if (Array.isArray(saved.chars) && saved.chars.length) {
      out.chars = saved.chars.filter((c) => c && c.id && c.name).map((c) => {
        const d = deepCopy(KS.character.DEFAULT_CHARACTERS.find((x) => x.id === c.id) || KS.character.DEFAULT_CHARACTERS[0]);
        const r = Object.assign(d, c);
        r.outfit = Object.assign({}, d.outfit, c.outfit || {});
        return r;
      });
      if (!out.chars.length) out.chars = deepCopy(base.chars);
    }
    if (saved.settings) {
      const s = saved.settings;
      Object.assign(out.settings, s);
      out.settings.vol = Object.assign({}, base.settings.vol, s.vol || {});
      delete out.settings.vol.music;
      out.settings.captions = Object.assign({}, base.settings.captions, s.captions || {});
    }
    if (!KS.FORMATS[out.settings.format]) out.settings.format = 'landscape';
    return out;
  }

  const app = {
    state: null,
    audio: new KS.AudioEngine(),
    playing: false,
    toast,
    charsChanged,
    renameInScript,
  };
  const S = () => app.state.settings;

  const canvas = $('cv');
  const renderer = new KS.Renderer(canvas);
  const animator = new KS.Animator();
  let P = null; // المشروع المبني
  let parsed = null;
  let t = 0; // الزمن الحالي
  let dirty = true;
  let fontsReady = false;
  let voiceFile = null; // { buffer, analysis, name }
  let exporting = null;
  let clean = null;

  // ===== الحفظ =====
  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => store.set(STORE_KEY, app.state), 400);
  }

  // ===== رسائل قصيرة =====
  let toastTimer = null;
  function toast(msg, ms) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms || 2600);
  }

  // ===== إعادة بناء المشروع من السيناريو =====
  function usedIds(cmds) {
    const ids = new Set();
    for (const c of cmds) {
      if (c.who) ids.add(c.who);
      for (const q of c.cues || []) if (q.cue && q.cue.whoId) ids.add(q.cue.whoId);
    }
    return ids;
  }

  function rebuild(opts) {
    opts = opts || {};
    const st = app.state;
    parsed = KS.parser.parse(st.script, st.chars);
    // الشخصيات التي أُنشئت تلقائياً من السيناريو تظهر في تبويب الشخصيات
    const used = usedIds(parsed.cmds);
    const before = st.chars.length;
    st.chars = st.chars.filter((c) => !c.auto || used.has(c.id));
    let charsAltered = st.chars.length !== before;
    const settings = { speed: S().speed, autoSfx: S().autoSfx, autoCamera: S().autoCamera };
    let voice = null, animVoice = null;
    if (S().voiceMode === 'file' && voiceFile) {
      const lines = parsed.cmds.filter((c) => c.type === 'say' && c.who).map((c) => c.words.map((w) => w.text));
      const aligned = lines.length ? KS.voiceover.align(lines, voiceFile.analysis) : null;
      voice = { aligned, duration: voiceFile.analysis.duration };
      animVoice = { mode: 'file', frames: true, frameAt: voiceFile.analysis.frameAt };
    }
    P = KS.timeline.build(parsed, st.chars, settings, voice);
    for (const c of P.chars) {
      if (!st.chars.find((x) => x.id === c.id)) {
        c.auto = true;
        st.chars.push(c);
        charsAltered = true;
      }
    }
    if (!st.chars.find((c) => !c.auto)) st.chars.forEach((c) => (c.auto = false));
    animator.setProject(P, animVoice);
    app.P = P;
    if (charsAltered && !opts.keepPanel) KS.panels.renderChars();
    // الواجهة
    $('tDur').textContent = fmtTime(P.duration);
    renderMarks();
    renderWarnings();
    const n = P.lines.length;
    const ns = P.scenes.length;
    const linesTxt = n === 1 ? 'جملة واحدة' : n === 2 ? 'جملتان' : n + (n <= 10 ? ' جمل' : ' جملة');
    const scTxt = ns === 1 ? 'مشهد واحد' : ns === 2 ? 'مشهدان' : ns + (ns <= 10 ? ' مشاهد' : ' مشهداً');
    $('scriptStat').textContent = linesTxt + ' · ' + scTxt + ' · ' + fmtTime(P.duration);
    try {
      renderEpisodes();
    } catch (err) { /* تجاهل */ }
    if (!$('titleText').value) $('titleText').placeholder = parsed.title ? 'من السيناريو: ' + parsed.title : 'يُؤخذ من أول سطر يبدأ بـ #';
    if (t > P.duration) t = P.duration;
    // إذا كان التشغيل جارياً نعيد جدولة الصوت من اللحظة الحالية
    if (app.playing && !exporting) {
      startClock(t);
      try {
        app.audio.play(P, t, P.chars);
      } catch (e) { /* بدون صوت */ }
    }
    dirty = true;
    save();
  }

  function renderMarks() {
    const m = $('marks');
    const D = P.duration || 1;
    let h = '';
    for (const l of P.lines) {
      const ch = P.chars.find((c) => c.id === l.who);
      const col = l.narrate ? '#c9c4d8' : ch ? ch.capColor || '#ffc21c' : '#ffc21c';
      h += '<i style="right:' + ((l.start / D) * 100).toFixed(2) + '%;width:' + Math.max(0.3, ((l.end - l.start) / D) * 100).toFixed(2) + '%;background:' + col + '"></i>';
    }
    for (const sc of P.scenes) if (sc.start > 0.01) h += '<i class="sc" style="right:' + ((sc.start / D) * 100).toFixed(2) + '%"></i>';
    m.innerHTML = h;
  }

  function renderWarnings() {
    const w = $('warnings');
    const list = parsed.warnings.slice(0, 6);
    w.innerHTML = list.map((x) => '<p>سطر ' + x.line + ': ' + escapeHtml(x.msg) + '</p>').join('');
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  let rebuildTimer = null;
  function scheduleRebuild(ms) {
    clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(() => rebuild({ keepPanel: true }), ms === undefined ? 450 : ms);
  }

  function charsChanged(light) {
    app.state.chars.forEach((c) => (c.auto = false));
    if (light) scheduleRebuild(120);
    else rebuild({ keepPanel: true });
  }

  function renameInScript(oldName, newName) {
    const esc = oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let re;
    try {
      re = new RegExp('(^|[^\\p{L}\\p{M}])' + esc + '(?=[^\\p{L}\\p{M}]|$)', 'gmu');
    } catch (e) {
      re = new RegExp('(^|[\\s\\[{(:،.!؟])' + esc + '(?=[\\s:(\\]}،.!؟]|$)', 'gm');
    }
    const ta = $('script');
    const nv = ta.value.replace(re, (m, pre) => pre + newName);
    if (nv !== ta.value) {
      ta.value = nv;
      app.state.script = nv;
    }
  }

  // ===== مقاس المسرح =====
  function fitStage() {
    const F = KS.FORMATS[S().format];
    const ar = F.W / F.H;
    const box = $('stageBox');
    const stage = $('stage');
    const isClean = document.body.classList.contains('clean');
    const narrow = window.innerWidth <= 960;
    let bw, bh;
    if (isClean) {
      bw = window.innerWidth;
      bh = window.innerHeight;
      box.style.height = '';
    } else {
      bw = box.clientWidth || window.innerWidth - 24;
      if (narrow) bh = S().format === 'portrait' ? Math.min(window.innerHeight * 0.7, 680) : bw / ar;
      else {
        box.style.height = '';
        bh = box.clientHeight || window.innerHeight * 0.66;
      }
    }
    let w = bw, h = w / ar;
    if (h > bh) {
      h = bh;
      w = h * ar;
    }
    w = Math.floor(w);
    h = Math.floor(h);
    stage.style.width = w + 'px';
    stage.style.height = h + 'px';
    if (narrow && !isClean) box.style.height = h + 'px';
    if (!exporting) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const scale = clamp((w * dpr) / F.W, 0.3, isClean ? 1 : 0.75);
      renderer.setResolution(Math.round(scale * 100) / 100);
    }
    dirty = true;
  }

  // ===== الرسم =====
  function renderOpts() {
    const s = S();
    const title = (s.titleText || '').trim() || (parsed && parsed.title) || '';
    return {
      captions: Object.assign({}, s.captions, { titleOn: !!(s.showTitle && title) }),
      comicWords: s.comicWords,
      showTitle: s.showTitle,
      title,
      watermark: (s.watermark || '').trim(),
    };
  }

  function draw(dt) {
    if (!P || !fontsReady) return;
    // صورة غلاف عند التوقف في البداية بدل الشاشة السوداء (قبل فتحة الدائرة)
    const poster = !app.playing && !exporting && !clean && t < 0.05;
    const fr = animator.frame(poster ? Math.min(0.7, P.duration) : t, dt, S().format);
    const o = renderOpts();
    if (poster) o.captions = Object.assign({}, o.captions, { on: false });
    renderer.render(fr, o);
    if (poster) animator.lastT = null;
  }

  function updateTransport() {
    const D = P ? P.duration : 0;
    $('tCur').textContent = fmtTime(t);
    const showBig = !app.playing && !clean && !exporting && P && (t < 0.05 || t >= P.duration - 0.05);
    if ($('bigPlay').hidden === !!showBig) $('bigPlay').hidden = !showBig;
    if (!scrubbing) $('scrub').value = D ? Math.round((t / D) * 1000) : 0;
    if (clean) {
      // لا شيء إضافي
    }
  }

  // ===== الساعة الرئيسية =====
  // ساعة الجهاز (performance.now) هي التي تحرّك الفيديو دائماً، حتى لو كان الصوت مكتوماً
  // أو متوقفاً أو لم يبدأ بعد على iPad/Safari. ساعة الصوت تُستخدم فقط لإعادة مزامنة الصوت
  // عندما نتأكد أنها تتقدّم فعلاً (Safari قد يُبقي currentTime ثابتاً عند الصفر).
  const AUDIO_LEAD = 0.08; // نفس التأخير الذي يبدأ به محرك الصوت
  let clock = null; // { wall0, t0 }
  const wallNow = () => (window.performance && performance.now ? performance.now() : Date.now());
  function startClock(fromT) {
    clock = { wall0: wallNow() + AUDIO_LEAD * 1000, t0: fromT };
    audioSync.lastWall = 0;
    audioSync.lastCtx = null;
    audioSync.lastFix = wallNow();
  }
  function clockT() {
    if (!clock) return t;
    return clock.t0 + Math.max(0, (wallNow() - clock.wall0) / 1000);
  }

  // إعادة مزامنة الصوت إذا تأخر أو بدأ متأخراً (مثلاً بعد فتح قفل الصوت في Safari)
  const audioSync = { lastWall: 0, lastCtx: null, lastFix: 0 };
  function syncAudio(vt) {
    const au = app.audio;
    const ctx = au.ctx;
    if (!ctx || !au.playing || exporting) return;
    const w = wallNow();
    if (w - audioSync.lastWall < 500) return;
    const ct = ctx.currentTime;
    const prevW = audioSync.lastWall, prevC = audioSync.lastCtx;
    audioSync.lastWall = w;
    audioSync.lastCtx = ct;
    if (ctx.state !== 'running' || prevC === null || !prevW) return;
    // هل ساعة الصوت تتقدّم فعلاً؟
    const healthy = ct - prevC >= ((w - prevW) / 1000) * 0.5;
    if (!healthy) return;
    const at = au.now();
    if (at === null) return;
    if (Math.abs(at - vt) > 0.15 && w - audioSync.lastFix > 1500) {
      audioSync.lastFix = w;
      try {
        au.play(P, vt, P.chars);
      } catch (e) { /* الصوت اختياري: الفيديو يستمر */ }
    }
  }

  // ===== حلقة الرسم =====
  let previewsLast = 0;
  let loopErrors = 0;
  function loop() {
    // نطلب الإطار التالي أولاً حتى لا تتوقف الحلقة أبداً مهما حدث
    requestAnimationFrame(loop);
    const now = wallNow();
    if (app.playing && P) {
      const prev = t;
      const endT = exporting ? P.duration + 0.25 : P.duration;
      const nt = Math.max(prev, clockT());
      if (nt >= endT) {
        t = Math.min(nt, P.duration);
        safeDraw(Math.max(0, t - prev));
        if (exporting) finishExport();
        else {
          pause();
          t = P.duration;
          if (clean) showCleanBar(true);
        }
      } else {
        t = nt;
        safeDraw(t - prev);
        syncAudio(t);
      }
      if (exporting) updateExportProgress();
      updateTransport();
      dirty = false;
    } else if (dirty) {
      safeDraw(0);
      updateTransport();
      dirty = false;
    }
    if (now - previewsLast > 33) {
      previewsLast = now;
      try {
        KS.panels.drawPreviews(now / 1000);
      } catch (e) { /* المعاينة المصغرة لا توقف الاستوديو */ }
    }
  }
  // خطأ في إطار واحد لا يوقف الفيديو ولا العداد
  function safeDraw(dt) {
    try {
      draw(dt);
    } catch (err) {
      loopErrors++;
      if (loopErrors <= 3 && window.console) console.error('frame error', err);
      animator.lastT = null;
    }
  }

  // ===== التشغيل =====
  let playFrom = 0;
  function play() {
    if (!P) return;
    if (t >= P.duration - 0.05) t = 0;
    playFrom = t;
    startClock(t);
    app.playing = true;
    document.body.classList.add('playing');
    $('bigPlay').hidden = true;
    // الصوت بعد تشغيل الساعة: لو فشل الصوت أو كان مكتوماً يستمر الفيديو
    try {
      app.audio.applyVolumes();
      app.audio.play(P, t, P.chars);
    } catch (e) { /* بدون صوت */ }
  }
  function pause() {
    try {
      app.audio.stop();
    } catch (e) { /* تجاهل */ }
    app.playing = false;
    clock = null;
    document.body.classList.remove('playing');
    dirty = true;
  }
  function toggle() {
    if (exporting) return;
    if (app.playing) pause();
    else play();
  }
  function seek(nt) {
    t = clamp(nt, 0, P ? P.duration : 0);
    if (app.playing) {
      playFrom = t;
      startClock(t);
      try {
        app.audio.play(P, t, P.chars);
      } catch (e) { /* بدون صوت */ }
    }
    dirty = true;
    updateTransport();
  }

  // ===== شريط الزمن =====
  let scrubbing = false, scrubWasPlaying = false;
  function bindTransport() {
    $('btnPlay').addEventListener('click', toggle);
    $('bigPlay').addEventListener('click', toggle);
    canvas.addEventListener('click', () => {
      if (!clean) toggle();
    });
    $('btnRestart').addEventListener('click', () => {
      if (exporting) return;
      seek(0);
      if (!app.playing) play();
    });
    const sc = $('scrub');
    sc.addEventListener('pointerdown', () => {
      scrubbing = true;
      scrubWasPlaying = app.playing;
      if (app.playing) pause();
    });
    const endScrub = () => {
      if (!scrubbing) return;
      scrubbing = false;
      if (scrubWasPlaying) play();
      scrubWasPlaying = false;
    };
    sc.addEventListener('pointerup', endScrub);
    sc.addEventListener('pointercancel', endScrub);
    sc.addEventListener('change', endScrub);
    sc.addEventListener('input', () => {
      if (!P || exporting) return;
      seek((sc.value / 1000) * P.duration);
    });
    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag) && e.target.type !== 'range') return;
      if (e.code === 'Space' || e.key === ' ') {
        if (tag === 'BUTTON') return;
        e.preventDefault();
        toggle();
      } else if (e.key === 'Escape' && clean) exitClean();
    });
  }

  // ===== المقاس =====
  function setFormat(f, quiet) {
    S().format = f;
    renderer.setFormat(f);
    $('fmtL').classList.toggle('on', f === 'landscape');
    $('fmtP').classList.toggle('on', f === 'portrait');
    $('fmtL').setAttribute('aria-pressed', f === 'landscape');
    $('fmtP').setAttribute('aria-pressed', f === 'portrait');
    document.body.dataset.format = f;
    animator.lastT = null;
    fitStage();
    save();
    if (!quiet) toast(f === 'portrait' ? 'وضع الشورتس 9:16 — الكاميرا تقترب تلقائياً' : 'وضع يوتيوب 16:9');
  }

  // ===== التبويبات =====
  function setTab(id) {
    document.querySelectorAll('.tabs [data-tab]').forEach((b) => {
      const on = b.dataset.tab === id;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on);
    });
    document.querySelectorAll('.panel .tab').forEach((p) => p.classList.toggle('on', p.id === 'tab-' + id));
    S().tab = id;
    save();
  }

  // ===== لوحة الصوت والترجمة =====
  function bindSettings() {
    const s = S();
    // رفع ملف الصوت الحقيقي
    $('audioFile').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) loadVoiceFile(f);
      try {
        e.target.value = '';
      } catch (err) { /* تجاهل */ }
    });
    $('btnVoiceRemove').addEventListener('click', removeVoiceFile);
    // السرعة
    const sp = $('speed');
    sp.value = s.speed;
    $('speedOut').textContent = (+s.speed).toFixed(2).replace(/\.?0+$/, '') + '×';
    sp.addEventListener('input', () => {
      s.speed = parseFloat(sp.value);
      $('speedOut').textContent = s.speed.toFixed(2).replace(/\.?0+$/, '') + '×';
      scheduleRebuild(200);
    });
    // مستويات الصوت
    [['volSfx', 'sfx'], ['volVoice', 'voice']].forEach(([id, k]) => {
      const el = $(id);
      el.value = s.vol[k];
      el.addEventListener('input', () => {
        s.vol[k] = parseFloat(el.value);
        app.audio.vol[k] = s.vol[k];
        app.audio.applyVolumes();
        save();
      });
      app.audio.vol[k] = s.vol[k];
    });
    [['autoSfx', 'autoSfx'], ['autoCam', 'autoCamera']].forEach(([id, k]) => {
      const el = $(id);
      el.checked = !!s[k];
      el.addEventListener('change', () => {
        s[k] = el.checked;
        rebuild({ keepPanel: true });
      });
    });
    // الترجمة
    const c = s.captions;
    $('capOn').checked = c.on;
    $('capOn').addEventListener('change', () => {
      c.on = $('capOn').checked;
      changed();
    });
    const styleBox = $('capStyle');
    const markStyle = () => styleBox.querySelectorAll('[data-cap]').forEach((b) => b.classList.toggle('on', b.dataset.cap === c.style));
    markStyle();
    styleBox.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cap]');
      if (!b) return;
      c.style = b.dataset.cap;
      markStyle();
      changed();
    });
    $('capSize').value = c.size;
    $('capSize').addEventListener('input', () => {
      c.size = parseFloat($('capSize').value);
      changed();
    });
    const posBox = $('capPos');
    const markPos = () => posBox.querySelectorAll('[data-pos]').forEach((b) => b.classList.toggle('on', b.dataset.pos === c.pos));
    markPos();
    posBox.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pos]');
      if (!b) return;
      c.pos = b.dataset.pos;
      markPos();
      changed();
    });
    $('capColors').checked = c.speakerColors;
    $('capColors').addEventListener('change', () => {
      c.speakerColors = $('capColors').checked;
      changed();
    });
    [['comicWords', 'comicWords'], ['showTitle', 'showTitle']].forEach(([id, k]) => {
      $(id).checked = !!s[k];
      $(id).addEventListener('change', () => {
        s[k] = $(id).checked;
        changed();
      });
    });
    [['titleText', 'titleText'], ['watermark', 'watermark']].forEach(([id, k]) => {
      $(id).value = s[k] || '';
      $(id).addEventListener('input', () => {
        s[k] = $(id).value;
        changed();
      });
    });
    function changed() {
      dirty = true;
      save();
    }
    updateVoiceUi();
  }

  // عزل اسم الملف داخل النص العربي حتى لا يختلط ترتيب "صوتي.m4a" مع ما حوله
  const iso = (str) => '\u2068' + str + '\u2069';

  function updateVoiceUi() {
    const on = !!voiceFile;
    $('voiceCard').classList.toggle('on', on);
    $('btnVoiceRemove').hidden = !on;
    $('btnVoiceUpload').textContent = on ? 'تغيير الملف الصوتي' : 'رفع صوتك (MP3 / WAV / M4A)';
    if (!on && voiceRestoring) {
      $('voiceStatus').textContent = '⏳ جارٍ تجهيز صوتك المحفوظ…';
      $('audioInfo').textContent = 'لحظة واحدة، نسترجع آخر ملف صوتي رفعته.';
      return;
    }
    $('voiceStatus').textContent = on
      ? '🎙️ صوتك الحقيقي: ' + iso(voiceFile.name) + ' (' + fmtTime(voiceFile.analysis.duration) + ')'
      : '🔇 الوضع الحالي: صامت — الفم يتحرك تلقائياً مع توقيت النص المكتوب';
    let info;
    if (!on) info = 'سجّل صوتك بتطبيق «المذكرات الصوتية» واقرأ جمل السيناريو بالترتيب، ثم ارفع الملف هنا. سيُحفظ تلقائياً ولن تحتاج رفعه مرة ثانية.';
    else if (voiceFile.saved === false) info = 'وُزّعت كلمات السيناريو على صوتك. ⚠️ لم نستطع حفظه في ذاكرة المتصفح (ربما التصفح الخاص مفعّل أو الذاكرة ممتلئة)، فستحتاج رفعه مرة ثانية عند فتح الصفحة.';
    else if (voiceFile.saved === null) info = 'وُزّعت كلمات السيناريو على صوتك، والفم والترجمة يتحركان معه. جارٍ حفظه في ذاكرة المتصفح…';
    else info = '💾 محفوظ في ذاكرة هذا المتصفح وجاهز كلما فتحت الاستوديو أو صنعت فيديو جديداً. الفم والترجمة يتحركان مع صوتك.';
    $('audioInfo').textContent = info;
  }

  // ===== الملف الصوتي: رفع، حفظ دائم في ذاكرة المتصفح، استرجاع، حذف =====
  // كل عملية تزيد الرقم، فلا تكتب عملية قديمة بطيئة فوق اختيار أحدث منها
  let voiceGen = 0;
  let voiceRestoring = false;

  function applyVoice(buffer, analysis, name, saved) {
    if (app.playing) pause();
    voiceFile = { buffer, analysis, name, saved };
    app.audio.voiceBuffer = buffer;
    app.audio.voiceMode = 'file';
    S().voiceMode = 'file';
    updateVoiceUi();
    rebuild({ keepPanel: true });
  }

  function removeVoiceFile() {
    if (voiceFile && voiceFile.saved && !window.confirm('حذف الملف الصوتي «' + iso(voiceFile.name) + '» من الاستوديو؟\nالملف الأصلي يبقى في ملفات الآيباد.')) return;
    voiceGen++;
    voiceRestoring = false;
    voiceFile = null;
    app.audio.voiceBuffer = null;
    app.audio.voiceMode = 'none';
    S().voiceMode = 'none';
    if (app.playing) pause();
    updateVoiceUi();
    rebuild({ keepPanel: true });
    if (KS.voiceStore) KS.voiceStore.clear().catch(() => {});
    toast('حُذف صوتك — رجعنا للوضع الصامت والفم يتحرك مع النص');
  }

  // قراءة الملف (مع بديل لنسخ Safari القديمة)
  function readFileBuffer(file) {
    if (file.arrayBuffer) return file.arrayBuffer();
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(fr.error);
      fr.readAsArrayBuffer(file);
    });
  }

  async function loadVoiceFile(file) {
    const gen = ++voiceGen;
    voiceRestoring = false;
    const info = $('audioInfo');
    info.textContent = 'جارٍ تحليل الصوت…';
    let buffer, analysis, copy;
    try {
      const ctx = app.audio.ensure();
      if (!ctx) throw new Error('no audio');
      const ab = await readFileBuffer(file);
      // نسخة للحفظ: فك الترميز يُفرغ البيانات الأصلية
      copy = ab.slice(0);
      buffer = await KS.voiceover.decode(ctx, ab);
      analysis = KS.voiceover.analyze(buffer);
    } catch (err) {
      if (gen === voiceGen) info.textContent = 'تعذّرت قراءة «' + iso(file.name || 'الملف') + '» كصوت. اختر ملف MP3 أو M4A أو WAV.';
      return;
    }
    if (gen !== voiceGen) return; // اختار المستخدم ملفاً آخر أو حذفه أثناء التحليل
    if (!analysis.segments.length) {
      info.textContent = 'الملف صامت تقريباً، جرّب تسجيلاً أوضح.';
      return;
    }
    const name = file.name || 'صوتي';
    applyVoice(buffer, analysis, name, null);
    toast('تم! الفم سيتحرك مع صوتك الحقيقي');
    let saved = false;
    try {
      if (!KS.voiceStore) throw new Error('no store');
      await KS.voiceStore.save({ name, type: file.type || '', size: copy.byteLength, data: copy, savedAt: Date.now() });
      saved = true;
    } catch (err) { /* الحفظ غير متاح: يعمل الملف في هذه الزيارة فقط */ }
    // إذا حُذف الملف أو تغيّر أثناء الحفظ: عملية الحذف/الحفظ الأحدث تُنفَّذ بعد هذه بالترتيب
    if (gen !== voiceGen) return;
    voiceFile.saved = saved;
    updateVoiceUi();
    if (saved) toast('💾 حُفظ صوتك — سيكون جاهزاً كلما فتحت الاستوديو', 3200);
  }

  // عند فتح الصفحة: نسترجع آخر ملف صوتي محفوظ بدون الحاجة لرفعه من جديد
  async function restoreVoice() {
    if (!KS.voiceStore) return;
    const gen = ++voiceGen;
    voiceRestoring = true;
    updateVoiceUi();
    let rec = null, buffer = null, analysis = null;
    try {
      rec = await KS.voiceStore.load();
      if (rec) {
        buffer = await KS.voiceover.decodeOffline(rec.data.slice(0));
        analysis = KS.voiceover.analyze(buffer);
      }
    } catch (err) {
      buffer = null;
    }
    if (gen !== voiceGen) return; // رفع المستخدم ملفاً جديداً أثناء الاسترجاع
    voiceRestoring = false;
    if (rec && buffer && analysis && analysis.segments.length) {
      applyVoice(buffer, analysis, rec.name || 'صوتي', true);
      toast('🎙️ رجع صوتك المحفوظ: ' + iso(rec.name || 'صوتي'), 3000);
    } else {
      // لا يوجد ملف محفوظ أو تعذّر تجهيزه: نبقى صامتين بهدوء (ولا نحذف المحفوظ تلقائياً)
      updateVoiceUi();
    }
  }

  // ===== السيناريو =====
  function bindScript() {
    const ta = $('script');
    ta.value = app.state.script;
    ta.addEventListener('input', () => {
      app.state.script = ta.value;
      scheduleRebuild();
    });
    $('btnDemo').addEventListener('click', () => {
      if (exporting) return;
      app.state.chars = deepCopy(KS.character.DEFAULT_CHARACTERS);
      setScript(KS.DEMO_SCRIPT);
      KS.panels.renderChars();
      toast('رجع المشهد التجريبي بشخصياته الأصلية');
    });
    renderEpisodes();
    $('episodeChips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-ep]');
      if (b) loadEpisode(b.dataset.ep);
    });
    $('btnBlank').addEventListener('click', () => {
      if (exporting) return;
      const n1 = app.state.chars[0].name, n2 = (app.state.chars[1] || app.state.chars[0]).name;
      setScript('# قصتي الجديدة\n[مشهد: حديقة | انتقال: دائرة]\n' + n1 + ' (سعيد): {حركة: يلوّح} مرحباً! هذه *قصتي* الجديدة!\n' + n2 + ' (متحمس): {حركة: يدخل} وأنا معك!\n');
      toast('اكتب قصتك الآن، والمعاينة تتحدث تلقائياً');
    });
    document.querySelector('.tabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tab]');
      if (b) setTab(b.dataset.tab);
    });
  }

  // ===== الحلقات الجاهزة =====
  function episodes() {
    return KS.EPISODES || [{ id: 'demo', name: 'أول فيديو لخطّوط', script: KS.DEMO_SCRIPT }];
  }
  function renderEpisodes() {
    const cur = app.state.script;
    $('episodeChips').innerHTML = episodes()
      .map((ep) => '<button type="button" class="chip' + (ep.script === cur ? ' on' : '') + '" data-ep="' + ep.id + '">' + ep.name + '</button>')
      .join('');
  }
  function loadEpisode(id) {
    if (exporting) return;
    const ep = episodes().find((x) => x.id === id);
    if (!ep) return;
    const cur = (app.state.script || '').trim();
    const isPreset = !cur || episodes().some((x) => x.script.trim() === cur);
    if (!isPreset && !window.confirm('سيُستبدل السيناريو اللي كتبته بالحلقة «' + ep.name + '». متابعة؟')) return;
    app.state.chars = deepCopy(KS.character.DEFAULT_CHARACTERS);
    setScript(ep.script);
    KS.panels.renderChars();
    if (ep.format && ep.format !== S().format) {
      setFormat(ep.format, true);
      toast('جاهزة: «' + ep.name + '» بمقاس ' + (ep.format === 'portrait' ? 'الشورتس 9:16' : 'يوتيوب 16:9') + ' — اضغط تشغيل ▶');
    } else toast('جاهزة: «' + ep.name + '» — اضغط تشغيل ▶');
  }

  function setScript(s) {
    const ta = $('script');
    ta.value = s;
    app.state.script = s;
    if (app.playing) pause();
    t = 0;
    rebuild();
  }

  // ===== العرض النظيف (لتسجيل الشاشة) =====
  let barTimer = null;
  function enterClean() {
    if (exporting) return;
    app.audio.ensure(); // داخل الضغطة: يوقظ الصوت قبل العدّ التنازلي
    pause();
    clean = { };
    document.body.classList.add('clean');
    $('cleanUi').hidden = false;
    $('bigPlay').hidden = true;
    const el = document.documentElement;
    try {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        const p = req.call(el);
        if (p && p.catch) p.catch(() => {});
      }
    } catch (e) { /* ملء الشاشة غير متاح هنا */ }
    fitStage();
    t = 0;
    dirty = true;
    countdown(() => play());
  }
  function countdown(done) {
    const cd = $('countdown');
    let n = 3;
    showCleanBar(false);
    const tick = () => {
      if (!clean) return;
      if (n === 0) {
        cd.textContent = '';
        done();
        return;
      }
      cd.textContent = String(n);
      app.audio.preview(n === 1 ? 'ding' : 'pop');
      n--;
      clean.cd = setTimeout(tick, 800);
    };
    tick();
  }
  function showCleanBar(show) {
    const bar = $('cleanBar');
    bar.classList.toggle('hide', !show);
    clearTimeout(barTimer);
    if (show && app.playing) barTimer = setTimeout(() => bar.classList.add('hide'), 2600);
  }
  function exitClean() {
    if (!clean) return;
    clearTimeout(clean.cd);
    clean = null;
    $('countdown').textContent = '';
    document.body.classList.remove('clean');
    $('cleanUi').hidden = true;
    try {
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
    } catch (e) { /* تجاهل */ }
    pause();
    fitStage();
  }
  function bindClean() {
    $('btnClean').addEventListener('click', enterClean);
    $('cleanExit').addEventListener('click', exitClean);
    $('cleanPlay').addEventListener('click', () => {
      toggle();
      showCleanBar(true);
    });
    $('cleanRestart').addEventListener('click', () => {
      app.audio.ensure();
      pause();
      t = 0;
      dirty = true;
      countdown(() => play());
    });
    // لمس الشاشة يظهر الأزرار
    document.addEventListener('pointerdown', (e) => {
      if (!clean) return;
      if (e.target.closest && e.target.closest('#cleanBar')) return;
      showCleanBar(true);
    });
    const onFs = () => {
      if (clean && !document.fullscreenElement && !document.webkitFullscreenElement && clean.wasFs) exitClean();
      else if (clean && (document.fullscreenElement || document.webkitFullscreenElement)) clean.wasFs = true;
      fitStage();
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
  }

  // ===== التصدير =====
  function openExport() {
    if (exporting || !P) return;
    pause();
    const F = KS.FORMATS[S().format];
    $('expSummary').textContent = 'سيُسجَّل الفيديو كاملاً (' + fmtTime(P.duration) + ') بمقاس ' + F.name + ' مع الأصوات والمؤثرات والترجمة.';
    const ok = KS.exporter.supported();
    const fmt = ok ? KS.exporter.pickMime() : null;
    $('expNote').textContent = ok
      ? 'التسجيل يتم في الوقت الحقيقي، يعني يستغرق نفس مدة الفيديو. الصيغة: ' + (fmt && fmt.ext === 'mp4' ? 'MP4' : 'WebM') + '.'
      : 'متصفحك لا يدعم التسجيل المباشر. استخدم زر «عرض نظيف» ثم سجّل الشاشة من مركز التحكم في الآيباد.';
    $('expStart').disabled = !ok;
    $('expQuality').value = S().exportQuality || '1';
    $('expFps').value = S().exportFps || '30';
    showExpStep('expSetup');
    $('exportModal').hidden = false;
  }
  function showExpStep(id) {
    ['expSetup', 'expRun', 'expDone'].forEach((x) => ($(x).hidden = x !== id));
  }
  function closeExport() {
    if (exporting) return;
    $('exportModal').hidden = true;
    const v = $('expVideo');
    try {
      v.pause();
    } catch (e) { /* تجاهل */ }
  }

  let lastBlobUrl = null;
  function startExport() {
    if (exporting || !P) return;
    const q = parseFloat($('expQuality').value) || 1;
    const fps = parseInt($('expFps').value, 10) || 30;
    S().exportQuality = $('expQuality').value;
    S().exportFps = $('expFps').value;
    save();
    const ctx = app.audio.ensure();
    const audioStream = ctx ? app.audio.recordStream() : null;
    renderer.setResolution(q);
    let rec;
    try {
      const px = canvas.width * canvas.height;
      const bitrate = Math.round(clamp(px * fps * 0.12, 3e6, 16e6));
      rec = new KS.exporter.Recorder(canvas, audioStream, fps, bitrate);
      rec.start();
    } catch (err) {
      fitStage();
      $('expNote').textContent = 'تعذّر بدء التسجيل على هذا المتصفح. استخدم «عرض نظيف» مع تسجيل الشاشة.';
      return;
    }
    exporting = { rec, stopped: false };
    showExpStep('expRun');
    $('expBar').style.width = '0%';
    $('expProg').textContent = '0%';
    document.body.classList.add('exporting');
    t = 0;
    animator.lastT = null;
    draw(0);
    play();
  }
  function updateExportProgress() {
    if (!exporting || !P) return;
    const p = clamp(t / P.duration, 0, 1);
    $('expBar').style.width = (p * 100).toFixed(1) + '%';
    $('expProg').textContent = Math.round(p * 100) + '% · ' + fmtTime(t) + ' / ' + fmtTime(P.duration);
  }
  async function finishExport(cancelled) {
    if (!exporting || exporting.stopped) return;
    exporting.stopped = true;
    const rec = exporting.rec;
    pause();
    let res = null;
    try {
      res = await rec.stop();
    } catch (e) {
      res = null;
    }
    exporting = null;
    document.body.classList.remove('exporting');
    fitStage();
    dirty = true;
    if (cancelled) {
      showExpStep('expSetup');
      return;
    }
    if (!res || !res.blob || !res.blob.size) {
      showExpStep('expSetup');
      $('expNote').textContent = 'لم يُسجَّل شيء، جرّب مرة أخرى أو استخدم «عرض نظيف» مع تسجيل الشاشة.';
      return;
    }
    if (lastBlobUrl) URL.revokeObjectURL(lastBlobUrl);
    lastBlobUrl = URL.createObjectURL(res.blob);
    const name = 'khattout-' + (S().format === 'portrait' ? 'shorts' : 'youtube') + '.' + res.ext;
    lastExport = { blob: res.blob, name, url: lastBlobUrl };
    $('expVideo').src = lastBlobUrl;
    $('expDoneMsg').textContent = 'الفيديو جاهز! (' + (res.ext === 'mp4' ? 'MP4' : 'WebM') + ' · ' + (res.blob.size / 1048576).toFixed(1) + ' ميغابايت)';
    $('expLink').href = lastBlobUrl;
    $('expLink').download = name;
    $('expLink').hidden = true;
    $('expSaveNote').textContent = '';
    showExpStep('expDone');
  }
  let lastExport = null;
  // خدمة حفظ الملفات داخل Claude (إن وُجدت) — تُطلب مبكراً لأنها قد تتأخر
  let downloadsNs = null;
  try {
    const cl = window.claude;
    if (cl && typeof cl.use === 'function') {
      Promise.resolve(cl.use('downloads')).then((ns) => (downloadsNs = ns || null), () => {});
    }
  } catch (e) { /* غير متاح */ }

  const SAVE_ERRORS = {
    declined: 'ألغيت الحفظ. اضغط «حفظ الفيديو» متى ما أردت.',
    rate_limited: 'انتظر لحظة ثم اضغط «حفظ الفيديو» مرة أخرى.',
    host_unavailable: 'هذا التطبيق لا يحفظ الملفات. افتح الصفحة في متصفح سفاري أو على الكمبيوتر لحفظ الفيديو.',
    too_large: 'الفيديو كبير جداً هنا. صدّره بجودة 720p ثم احفظه.',
  };

  async function saveExport() {
    if (!lastExport) return;
    const note = $('expSaveNote');
    if (downloadsNs && typeof downloadsNs.save === 'function') {
      try {
        note.textContent = 'أكّد الحفظ في النافذة التي ظهرت…';
        await downloadsNs.save({ filename: lastExport.name, data: lastExport.blob });
        note.textContent = 'تم الحفظ ✓ — على الآيباد تجده في تطبيق الملفات، ومنه ترفعه على يوتيوب أو تيك توك.';
        return;
      } catch (err) {
        const code = err && err.code;
        if (SAVE_ERRORS[code]) {
          note.textContent = SAVE_ERRORS[code];
          return;
        }
        /* غير متاح: ننتقل للطريقة العادية */
      }
    }
    // خارج Claude: رابط تحميل عادي
    try {
      const a = $('expLink');
      a.hidden = false;
      a.click();
      note.textContent = 'إذا لم يبدأ التحميل اضغط «تحميل الملف»، أو اضغط مطولاً على الفيديو واختر «حفظ».';
    } catch (e) {
      note.textContent = 'اضغط مطولاً على الفيديو واختر «حفظ».';
    }
  }
  function bindExport() {
    $('btnExport').addEventListener('click', openExport);
    $('expCancel1').addEventListener('click', closeExport);
    $('expStart').addEventListener('click', startExport);
    $('expStop').addEventListener('click', () => finishExport(true));
    $('expClose').addEventListener('click', closeExport);
    $('expSave').addEventListener('click', saveExport);
    $('exportModal').addEventListener('click', (e) => {
      if (e.target === $('exportModal')) closeExport();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && exporting) {
        finishExport(true);
        toast('توقف التصدير لأنك خرجت من الصفحة، أعد المحاولة وابقَ فيها', 4000);
      } else if (document.hidden && app.playing) pause();
    });
  }

  // ===== الإقلاع =====
  // كل خطوة إقلاع معزولة: فشل جزء واحد لا يوقف الرسم ولا التشغيل
  function step(name, fn) {
    try {
      fn();
    } catch (err) {
      if (window.console) console.error('boot step failed:', name, err);
      if (window.KS_SHOW_ERROR) window.KS_SHOW_ERROR(name + ': ' + (err && err.message ? err.message : err));
    }
  }

  let started = false;
  function start(hotData) {
    if (started) return;
    started = true;
    // حلقة الرسم تبدأ أولاً قبل أي شيء آخر
    requestAnimationFrame(loop);
    window.KS.app = app;
    step('state', () => {
      const saved = hotData && hotData.state ? hotData.state : store.get(STORE_KEY);
      app.state = merge(DEFAULTS, saved);
    });
    if (!app.state) app.state = merge(DEFAULTS, null);
    // لا يوجد صوت مولَّد: نبدأ صامتين، ثم يُسترجع آخر ملف صوتي محفوظ في ذاكرة المتصفح (إن وُجد)
    app.state.settings.voiceMode = 'none';
    app.audio.voiceMode = 'none';
    step('hot', () => {
      if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ state: app.state }));
    });
    step('panels', () => KS.panels.init(app));
    step('script', bindScript);
    step('settings', bindSettings);
    step('transport', bindTransport);
    step('clean', bindClean);
    step('export', bindExport);
    step('format-buttons', () => {
      $('fmtSeg').addEventListener('click', (e) => {
        const b = e.target.closest('[data-fmt]');
        if (b && !exporting) setFormat(b.dataset.fmt);
      });
    });
    step('tab', () => setTab(app.state.settings.tab || 'script'));
    step('format', () => setFormat(app.state.settings.format, true));
    step('build', () => rebuild());
    step('voice-restore', () => {
      restoreVoice().catch(() => {});
    });
    step('resize', () => {
      window.addEventListener('resize', fitStage);
      window.addEventListener('orientationchange', () => setTimeout(fitStage, 250));
      if (window.ResizeObserver) new ResizeObserver(() => fitStage()).observe($('stageBox'));
    });
    // الخطوط العربية قبل أول رسم (مع مهلة: لا ننتظر للأبد)
    const fontsDone = () => {
      if (fontsReady) return;
      fontsReady = true;
      dirty = true;
      $('loading').hidden = true;
    };
    setTimeout(fontsDone, 2500);
    step('fonts', () => {
      const fonts = ['400 60px "Lalezar"', '800 60px "Baloo Bhaijaan 2"', '700 40px "Cairo"'];
      if (!document.fonts || !document.fonts.load) return fontsDone();
      Promise.all(fonts.map((f) => {
        try {
          return Promise.resolve(document.fonts.load(f, 'خطّوط abc')).catch(() => null);
        } catch (e) {
          return null;
        }
      })).then(fontsDone, fontsDone);
    });
    app.debug = {
      get t() { return t; },
      set t(v) { seek(v); },
      get P() { return P; },
      play, pause, seek, rebuild, setFormat, enterClean, exitClean, openExport, startExport,
      get exporting() { return !!exporting; },
      get lastExport() { return lastExport; },
      loadVoiceFile,
      restoreVoice,
      get voiceFile() { return voiceFile; },
    };
  }

  const hot = window.claude && window.claude.hot;
  if (hot && typeof hot.ready === 'function') {
    try {
      hot.ready(start);
    } catch (e) {
      start({});
    }
    // احتياط: إذا لم يستدعِ المضيف start خلال ثانيتين نبدأ بأنفسنا
    setTimeout(() => start({}), 2000);
  } else start((hot && hot.data) || {});
})();
