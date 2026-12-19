/* اللوحة الجانبية: أدوات كتابة السيناريو، محرر الشخصيات والملابس، الصوت، الترجمة */
(() => {
  const KS = (window.KS = window.KS || {});
  const A = KS.arabic;
  const O = KS.outfits;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const SKINS = ['#fffaf0', '#ffe3c8', '#f3d3b0', '#dca775', '#a86b3c', '#6b4226'];
  const HAIR = { curl: 'خصلة حلزونية', spikes: 'شعر منكوش', bun: 'كعكة', long: 'شعر طويل', mohawk: 'موهوك', none: 'أصلع' };
  const HEADS = { round: 'دائري', wide: 'عريض', tall: 'طويل' };
  const HAIR_COLORS = ['#ff7b1c', '#8a5a2b', '#2a1a10', '#ffd23f', '#e8412c', '#5b3fc4', '#20b2aa', '#ffffff'];

  let app;

  // ===== إدراج نص في السيناريو مع الحفاظ على التراجع =====
  function insert(text, asLine) {
    const ta = $('script');
    ta.focus();
    let s = ta.selectionStart, e = ta.selectionEnd;
    const val = ta.value;
    if (asLine) {
      const lineEnd = val.indexOf('\n', e);
      const pos = lineEnd === -1 ? val.length : lineEnd;
      const lineStart = val.lastIndexOf('\n', s - 1) + 1;
      const cur = val.slice(lineStart, pos).trim();
      ta.setSelectionRange(pos, pos);
      text = (cur || pos === 0 ? (pos === 0 && !cur ? '' : '\n') : '\n') + text;
      if (!cur && pos === lineStart) text = text.replace(/^\n/, '');
    } else {
      const before = val.slice(0, s);
      if (before && !/\s$/.test(before)) text = ' ' + text;
      text += ' ';
    }
    let ok = false;
    try {
      ok = document.execCommand('insertText', false, text);
    } catch (err) { ok = false; }
    if (!ok) {
      const a = ta.selectionStart, b = ta.selectionEnd;
      ta.value = ta.value.slice(0, a) + text + ta.value.slice(b);
      ta.setSelectionRange(a + text.length, a + text.length);
    }
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // هل المؤشر داخل سطر حوار؟
  function cursorInDialog() {
    const ta = $('script');
    const val = ta.value, s = ta.selectionStart;
    const ls = val.lastIndexOf('\n', s - 1) + 1;
    const le = val.indexOf('\n', s);
    const line = val.slice(ls, le === -1 ? val.length : le);
    return /^[^:{\[]{1,30}:/.test(line.trim()) && s > ls + line.indexOf(':');
  }

  // ===== أدوات السيناريو =====
  const TOOLS = [
    { id: 'line', name: '+ جملة' },
    { id: 'sfx', name: '+ صوت' },
    { id: 'act', name: '+ حركة' },
    { id: 'cam', name: '+ كاميرا' },
    { id: 'scene', name: '+ مشهد' },
    { id: 'outfit', name: '+ ملابس' },
    { id: 'music', name: '+ موسيقى' },
    { id: 'wait', name: '+ انتظار' },
  ];
  let openTool = null;
  const pick = { who: null, bg: 'room', tr: 'iris', mood: 'happy' };

  function buildTools() {
    const box = $('scriptTools');
    box.innerHTML = TOOLS.map((t) => '<button type="button" id="tool-' + t.id + '" data-tool="' + t.id + '">' + t.name + '</button>').join('');
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-tool]');
      if (!b) return;
      openTool = openTool === b.dataset.tool ? null : b.dataset.tool;
      renderPicker();
    });
    $('picker').addEventListener('click', onPickerClick);
  }

  function chips(list, attr, sel) {
    return '<div class="chips">' + list.map(([id, name]) => '<button type="button" class="chip' + (sel === id ? ' on' : '') + '" data-' + attr + '="' + esc(id) + '">' + esc(name) + '</button>').join('') + '</div>';
  }

  function renderPicker() {
    document.querySelectorAll('#scriptTools button').forEach((b) => b.classList.toggle('on', b.dataset.tool === openTool));
    const pk = $('picker');
    if (!openTool) {
      pk.hidden = true;
      return;
    }
    pk.hidden = false;
    const chars = app.state.chars;
    if (!pick.who || !chars.find((c) => c.id === pick.who)) pick.who = chars[0].id;
    const whoChips = '<p>الشخصية:</p>' + chips(chars.map((c) => [c.id, c.name]), 'who', pick.who);
    let html = '';
    switch (openTool) {
      case 'line':
        html = whoChips + '<p>اختر الشعور لإضافة سطر جديد:</p>' + chips(Object.keys(A.EMOTION_NAMES).map((k) => [k, A.EMOTION_NAMES[k]]), 'emo');
        break;
      case 'sfx':
        html = '<p>اضغط للاستماع والإدراج:</p>' + chips(Object.keys(A.SFX_NAMES).map((k) => [k, A.SFX_NAMES[k]]), 'sfx');
        break;
      case 'act':
        html = whoChips + '<p>الحركة:</p>' + chips(Object.keys(A.ACTION_NAMES).map((k) => [k, A.ACTION_NAMES[k]]), 'act');
        break;
      case 'cam':
        html = chips(Object.keys(A.CAMERA_NAMES).map((k) => [k, A.CAMERA_NAMES[k]]), 'cam');
        break;
      case 'scene':
        html = '<p>الخلفية:</p>' + chips(Object.keys(A.BACKGROUND_NAMES).map((k) => [k, A.BACKGROUND_NAMES[k]]), 'bg', pick.bg) +
          '<p>الانتقال:</p>' + chips(Object.keys(A.TRANSITION_NAMES).map((k) => [k, A.TRANSITION_NAMES[k]]), 'tr', pick.tr) +
          '<p>الموسيقى:</p>' + chips(Object.keys(A.MUSIC_NAMES).map((k) => [k, A.MUSIC_NAMES[k]]), 'mood', pick.mood) +
          '<div class="row"><button type="button" class="btn small" data-insert-scene="1">إدراج المشهد</button></div>';
        break;
      case 'outfit':
        html = whoChips + '<p>الطقم:</p>' + chips(Object.keys(O.PRESETS).map((k) => [k, O.PRESETS[k].name]), 'preset');
        break;
      case 'music':
        html = chips(Object.keys(A.MUSIC_NAMES).map((k) => [k, A.MUSIC_NAMES[k]]), 'music');
        break;
      case 'wait':
        html = chips([['0.5', 'نصف ثانية'], ['1', 'ثانية'], ['2', 'ثانيتان'], ['3', '3 ثوانٍ']], 'wait');
        break;
    }
    pk.innerHTML = html;
  }

  function onPickerClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    const who = app.state.chars.find((c) => c.id === pick.who) || app.state.chars[0];
    if (d.who) {
      pick.who = d.who;
      renderPicker();
      return;
    }
    if (d.bg) {
      pick.bg = d.bg;
      renderPicker();
      return;
    }
    if (d.tr) {
      pick.tr = d.tr;
      renderPicker();
      return;
    }
    if (d.mood) {
      pick.mood = d.mood;
      renderPicker();
      return;
    }
    if (d.emo) insert(who.name + ' (' + A.EMOTION_NAMES[d.emo] + '): ', true);
    else if (d.sfx) {
      app.audio.preview(d.sfx);
      insert('{صوت: ' + A.SFX_NAMES[d.sfx] + '}', !cursorInDialog());
    } else if (d.act) {
      if (cursorInDialog()) insert('{حركة: ' + A.ACTION_NAMES[d.act] + '}', false);
      else insert('{حركة ' + who.name + ': ' + A.ACTION_NAMES[d.act] + '}', true);
    } else if (d.cam) insert('{كاميرا: ' + A.CAMERA_NAMES[d.cam] + '}', !cursorInDialog());
    else if (d.insertScene) insert('\n[مشهد: ' + A.BACKGROUND_NAMES[pick.bg] + ' | انتقال: ' + A.TRANSITION_NAMES[pick.tr] + ' | موسيقى: ' + A.MUSIC_NAMES[pick.mood] + ']', true);
    else if (d.preset) insert('[ملابس ' + who.name + ': ' + O.PRESETS[d.preset].name + ']', true);
    else if (d.music) {
      previewMusic(d.music);
      insert('{موسيقى: ' + A.MUSIC_NAMES[d.music] + '}', true);
    } else if (d.wait) insert('{انتظار: ' + d.wait + '}', true);
  }

  function previewMusic(mood) {
    const au = app.audio;
    if (!au.ensure() || mood === 'none' || !KS.MOODS[mood]) return;
    if (app.playing) return;
    au.stop();
    const stepDur = 60 / KS.MOODS[mood].bpm / 4;
    const t0 = au.ctx.currentTime + 0.05;
    for (let k = 0; k < 64 && k * stepDur < 4.2; k++) au.musicStep(mood, k, t0 + k * stepDur, stepDur, 0);
  }

  // ===== محرر الشخصيات =====
  const previewEmo = {};
  function renderChars() {
    const list = $('charList');
    const chars = app.state.chars;
    list.innerHTML = chars.map((c, i) => charCard(c, i)).join('');
    $('btnAddChar').hidden = chars.length >= 4;
  }

  function sel(id, cat, val) {
    const opts = O.CATALOG[cat];
    return '<select id="' + id + '" data-cat="' + cat + '">' + Object.keys(opts).map((k) => '<option value="' + k + '"' + (k === val ? ' selected' : '') + '>' + esc(opts[k]) + '</option>').join('') + '</select>';
  }
  function swatches(cid, key, list, val) {
    return '<div class="swatches">' + list.map((c, k) => '<button type="button" class="sw' + (c === val ? ' on' : '') + '" id="sw-' + cid + '-' + key + '-' + k + '" style="background:' + c + '" data-key="' + key + '" data-val="' + c + '" aria-label="لون"></button>').join('') + '</div>';
  }

  function charCard(c, i) {
    const o = c.outfit;
    const id = c.id;
    const emo = previewEmo[id] || 'happy';
    return '<div class="char" data-cid="' + id + '">' +
      '<div class="char-head"><canvas width="260" height="340" data-prev="' + id + '"></canvas><div class="meta">' +
      '<input type="text" id="name-' + id + '" data-field="name" value="' + esc(c.name) + '" aria-label="اسم الشخصية">' +
      '<div class="emos">' + Object.keys(A.EMOTION_NAMES).map((k) => '<button type="button" class="chip' + (k === emo ? ' on' : '') + '" data-emo="' + k + '">' + A.EMOTION_NAMES[k] + '</button>').join('') + '</div>' +
      '<div class="mini-row"><button type="button" class="btn small" data-voice="1">اختبار الصوت</button>' + (i > 0 ? '<button type="button" class="btn small ghost" data-del="1">حذف</button>' : '') + '</div>' +
      '</div></div>' +
      '<div class="char-body">' +
      '<h4>الطقم الجاهز</h4><div class="chips">' + Object.keys(O.PRESETS).map((k) => '<button type="button" class="chip" data-preset="' + k + '">' + O.PRESETS[k].name + '</button>').join('') + '</div>' +
      '<h4>الملابس والإكسسوارات</h4><div class="grid2">' +
      Object.keys(O.CATALOG).map((cat) => '<label>' + O.CATEGORY_NAMES[cat] + sel('o-' + id + '-' + cat, cat, o[cat] || (cat === 'shoes' ? 'sneakers' : 'none')) + '</label>').join('') +
      '</div>' +
      (o.prop === 'sign' ? '<label class="field">نص اللافتة<input type="text" id="sign-' + id + '" data-field="signText" value="' + esc(o.signText || '') + '"></label>' : '') +
      '<h4>لون الملابس</h4>' + swatches(id, 'topColor', O.COLORS, o.topColor) +
      '<h4>لون القبعة</h4>' + swatches(id, 'hatColor', O.COLORS, o.hatColor) +
      '<h4>لون الحذاء</h4>' + swatches(id, 'shoeColor', O.COLORS, o.shoeColor) +
      '<h4>لون الإضافات (عباءة، وشاح…)</h4>' + swatches(id, 'extraColor', O.COLORS, o.extraColor) +
      '<h4>الشكل</h4>' +
      '<div class="grid2"><label>الشعر<select id="hair-' + id + '" data-field="hair">' + Object.keys(HAIR).map((k) => '<option value="' + k + '"' + (k === c.hair ? ' selected' : '') + '>' + HAIR[k] + '</option>').join('') + '</select></label>' +
      '<label>الرأس<select id="head-' + id + '" data-field="head">' + Object.keys(HEADS).map((k) => '<option value="' + k + '"' + (k === c.head ? ' selected' : '') + '>' + HEADS[k] + '</option>').join('') + '</select></label></div>' +
      '<h4>لون البشرة</h4>' + swatches(id, 'skin', SKINS, c.skin) +
      '<h4>لون الشعر</h4>' + swatches(id, 'hairColor', HAIR_COLORS, c.hairColor) +
      '<label class="field">الطول<input type="range" id="scale-' + id + '" data-field="scale" min="0.75" max="1.15" step="0.01" value="' + c.scale + '"></label>' +
      '<label class="field">طبقة الصوت<input type="range" id="pitch-' + id + '" data-field="pitch" min="110" max="420" step="5" value="' + c.pitch + '"></label>' +
      '</div></div>';
  }

  function charEvents() {
    const list = $('charList');
    list.addEventListener('click', (e) => {
      const card = e.target.closest('.char');
      if (!card) return;
      const c = app.state.chars.find((x) => x.id === card.dataset.cid);
      if (!c) return;
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.emo) {
        previewEmo[c.id] = b.dataset.emo;
        card.querySelectorAll('[data-emo]').forEach((x) => x.classList.toggle('on', x === b));
        return;
      }
      if (b.dataset.voice) {
        app.audio.previewVoice(c);
        return;
      }
      if (b.dataset.del) {
        app.state.chars = app.state.chars.filter((x) => x !== c);
        renderChars();
        app.charsChanged();
        return;
      }
      if (b.dataset.preset) {
        c.outfit = O.applyPreset(c.outfit, b.dataset.preset);
        renderChars();
        app.charsChanged();
        return;
      }
      if (b.dataset.key) {
        const key = b.dataset.key;
        if (key === 'skin' || key === 'hairColor') c[key] = b.dataset.val;
        else c.outfit[key] = b.dataset.val;
        b.parentNode.querySelectorAll('.sw').forEach((x) => x.classList.toggle('on', x === b));
        app.charsChanged();
      }
    });
    list.addEventListener('change', (e) => {
      const card = e.target.closest('.char');
      if (!card) return;
      const c = app.state.chars.find((x) => x.id === card.dataset.cid);
      const el = e.target;
      if (el.dataset.cat) {
        c.outfit[el.dataset.cat] = el.value;
        if (el.dataset.cat === 'prop') renderChars();
        app.charsChanged();
      } else if (el.dataset.field === 'name') {
        const old = c.name;
        const nv = el.value.trim() || old;
        c.name = nv;
        if (old !== nv) app.renameInScript(old, nv);
        app.charsChanged();
      } else if (el.dataset.field === 'hair' || el.dataset.field === 'head') {
        c[el.dataset.field] = el.value;
        app.charsChanged();
      }
    });
    list.addEventListener('input', (e) => {
      const card = e.target.closest('.char');
      if (!card) return;
      const c = app.state.chars.find((x) => x.id === card.dataset.cid);
      const el = e.target;
      if (el.dataset.field === 'scale' || el.dataset.field === 'pitch') {
        c[el.dataset.field] = parseFloat(el.value);
        app.charsChanged(true);
      } else if (el.dataset.field === 'signText') {
        c.outfit.signText = el.value;
        app.charsChanged(true);
      }
    });
    $('btnAddChar').addEventListener('click', () => {
      const chars = app.state.chars;
      if (chars.length >= 4) return;
      const names = ['زيزي', 'فهد', 'سوسو', 'نمنم'];
      const base = KS.util.deepCopy(KS.character.DEFAULT_CHARACTERS[chars.length % 2]);
      let n = 1;
      while (chars.find((c) => c.id === 'u' + n)) n++;
      base.id = 'u' + n;
      base.name = names.find((nm) => !chars.find((c) => c.name === nm)) || 'شخصية ' + (chars.length + 1);
      base.hair = ['bun', 'long', 'mohawk', 'spikes'][chars.length % 4];
      base.hairColor = HAIR_COLORS[(chars.length * 3) % HAIR_COLORS.length];
      base.skin = SKINS[(chars.length * 2) % SKINS.length];
      base.pitch = 150 + chars.length * 60;
      base.capColor = ['#4cc9f0', '#ff8ad8', '#ffe14d', '#b39dff'][chars.length % 4];
      base.outfit = O.applyPreset(base.outfit, ['student', 'party', 'summer', 'scientist'][chars.length % 4]);
      chars.push(base);
      renderChars();
      app.charsChanged();
      app.toast('أُضيفت ' + base.name + '! اكتب اسمها في السيناريو لتظهر.');
    });
  }

  // رسم المعاينات المصغرة للشخصيات (فقط عند ظهور تبويب الشخصيات)
  function drawPreviews(t) {
    if (!$('tab-chars').classList.contains('on')) return;
    document.querySelectorAll('canvas[data-prev]').forEach((cv) => {
      const c = app.state.chars.find((x) => x.id === cv.dataset.prev);
      if (!c) return;
      const ctx = cv.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#5ec4b6';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#d08b52';
      ctx.fillRect(0, cv.height * 0.9, cv.width, cv.height * 0.1);
      if (!cv._ch || cv._ch.def !== c) cv._ch = new KS.character.Character(c);
      const ch = cv._ch;
      const E = KS.character.EMOTIONS[previewEmo[c.id] || 'happy'];
      const pose = Object.assign({}, KS.character.POSE_BASE, E.pose, { breath: 1 + 0.015 * Math.sin(t * 2.2) });
      pose.aF += 0.05 * Math.sin(t * 1.7);
      pose.footF = { x: 18, y: 0 };
      pose.footB = { x: -14, y: 0 };
      const face = Object.assign({}, KS.character.FACE_BASE, E.face);
      const ph = (t % 3.2);
      face.blink = ph > 3.0 && ph < 3.16 ? 1 - Math.abs((ph - 3.0) / 0.08 - 1) : 0;
      ch.update({ x: 0, y: 0, dir: 1, pose, face, outfit: c.outfit }, 1 / 30, t);
      ctx.save();
      ctx.translate(cv.width / 2, cv.height * 0.9);
      const k = (cv.height * 0.8) / 470 / (c.scale || 1) * 0.95;
      ctx.scale(k, k);
      ch.draw(ctx, t);
      ctx.restore();
    });
  }

  // ===== الصوت والترجمة =====
  function buildAudioPads() {
    $('sfxPad').innerHTML = Object.keys(A.SFX_NAMES).filter((k) => k !== 'slap' && k !== 'clap').map((k) => '<button type="button" class="chip" id="sfx-' + k + '" data-sfx="' + k + '">' + A.SFX_NAMES[k] + '</button>').join('');
    $('sfxPad').addEventListener('click', (e) => {
      const b = e.target.closest('[data-sfx]');
      if (b) app.audio.preview(b.dataset.sfx);
    });
    $('musicPad').innerHTML = Object.keys(A.MUSIC_NAMES).filter((k) => k !== 'none').map((k) => '<button type="button" class="chip" id="mus-' + k + '" data-mus="' + k + '">' + A.MUSIC_NAMES[k] + '</button>').join('');
    $('musicPad').addEventListener('click', (e) => {
      const b = e.target.closest('[data-mus]');
      if (b) previewMusic(b.dataset.mus);
    });
    $('capStyle').innerHTML = Object.keys(KS.captions.STYLES).map((k) => '<button type="button" class="chip cap-' + k + '" id="cap-' + k + '" data-cap="' + k + '">' + KS.captions.STYLES[k].name + '</button>').join('');
  }

  function init(a) {
    app = a;
    buildTools();
    charEvents();
    buildAudioPads();
    renderChars();
  }

  KS.panels = { init, renderChars, renderPicker, drawPreviews, insert };
})();
