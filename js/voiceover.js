/* الصوت الحقيقي المرفوع: تحليل الملف لمزامنة الفم + توزيع كلمات السيناريو على الكلام تلقائياً */
(() => {
  const KS = (window.KS = window.KS || {});
  const { clamp } = KS.util;
  const RATE = 100; // إطارات تحليل في الثانية

  function decode(ctx, arrayBuffer) {
    return new Promise((resolve, reject) => {
      // صيغة الاستدعاء القديمة تعمل على كل نسخ Safari
      const p = ctx.decodeAudioData(arrayBuffer, resolve, reject);
      if (p && p.then) p.then(resolve, reject);
    });
  }

  // فك ترميز بدون لمس محرك الصوت: يُستخدم عند فتح الصفحة لاسترجاع الصوت المحفوظ،
  // لأن تشغيل الصوت في iPad يجب أن يبدأ من ضغطة زر، وفك الترميز هنا لا يحتاج ضغطة.
  function decodeOffline(arrayBuffer) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) return Promise.reject(new Error('no offline audio'));
    let ctx;
    try {
      ctx = new OAC(1, 1, 44100);
    } catch (e) {
      return Promise.reject(e);
    }
    return decode(ctx, arrayBuffer);
  }

  function analyze(buffer) {
    const sr = buffer.sampleRate;
    const n = buffer.length;
    const chs = buffer.numberOfChannels;
    const data = new Float32Array(n);
    for (let c = 0; c < chs; c++) {
      const d = buffer.getChannelData(c);
      for (let i = 0; i < n; i++) data[i] += d[i] / chs;
    }
    const hop = Math.floor(sr / RATE);
    const win = hop * 2;
    const frames = Math.floor(n / hop);
    const rms = new Float32Array(frames), zcr = new Float32Array(frames), low = new Float32Array(frames);
    const alpha = 1 - Math.exp((-2 * Math.PI * 600) / sr);
    let lp = 0;
    const lpSig = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      lp += alpha * (data[i] - lp);
      lpSig[i] = lp;
    }
    for (let f = 0; f < frames; f++) {
      const s = f * hop, e = Math.min(n, s + win);
      let sum = 0, lsum = 0, z = 0;
      for (let i = s; i < e; i++) {
        sum += data[i] * data[i];
        lsum += lpSig[i] * lpSig[i];
        if (i > s && (data[i] >= 0) !== (data[i - 1] >= 0)) z++;
      }
      const len = Math.max(1, e - s);
      rms[f] = Math.sqrt(sum / len);
      low[f] = sum > 0 ? lsum / sum : 0;
      zcr[f] = z / len;
    }
    // تطبيع حسب مستوى الصوت (النسبة المئوية 95)
    const sorted = Array.from(rms).sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)] || 1e-4;
    const floor = sorted[Math.floor(sorted.length * 0.2)] || 0;
    const thr = Math.max(floor * 2.2, p95 * 0.12, 0.004);
    const open = new Float32Array(frames);
    const vis = new Array(frames);
    let sm = 0;
    for (let f = 0; f < frames; f++) {
      const o = clamp((rms[f] - thr) / Math.max(1e-5, p95 - thr), 0, 1.1);
      sm = o > sm ? sm + (o - sm) * 0.7 : sm + (o - sm) * 0.35;
      open[f] = sm;
      let v = 'closed';
      if (sm > 0.08) {
        if (zcr[f] > 0.25) v = 'wide';
        else if (low[f] > 0.86) v = 'o';
        else if (sm > 0.55) v = 'open';
        else v = 'mid';
      }
      vis[f] = v;
    }
    // مقاطع الكلام
    const voiced = [];
    let st = -1;
    for (let f = 0; f <= frames; f++) {
      const on = f < frames && rms[f] > thr;
      if (on && st < 0) st = f;
      if (!on && st >= 0) {
        voiced.push([st / RATE, f / RATE]);
        st = -1;
      }
    }
    const segs = [];
    for (const s of voiced) {
      const last = segs[segs.length - 1];
      if (last && s[0] - last[1] < 0.18) last[1] = s[1];
      else segs.push(s.slice());
    }
    const segments = segs.filter((s) => s[1] - s[0] >= 0.08);
    return {
      duration: buffer.duration, open, vis, segments,
      frameAt(t) {
        const i = Math.floor(t * RATE);
        if (i < 0 || i >= frames) return { open: 0, v: 'closed' };
        return { open: open[i], v: vis[i] };
      },
    };
  }

  // توزيع كلمات الجمل على أجزاء الكلام في الملف
  function align(lines, an) {
    const segs = an.segments;
    if (!segs.length || !lines.length) return null;
    const weightOf = (w) => KS.arabic.wordLetterCount(w) + 1.5;
    // إذا وُجدت فواصل صمت طويلة بعدد الجمل نستخدمها حدوداً للجمل
    const gaps = [];
    for (let i = 1; i < segs.length; i++) gaps.push({ i, len: segs[i][0] - segs[i - 1][1] });
    const L = lines.length;
    let chunks;
    const big = gaps.filter((g) => g.len >= 0.3).sort((a, b) => b.len - a.len).slice(0, L - 1).sort((a, b) => a.i - b.i);
    if (big.length === L - 1) {
      chunks = [];
      let s0 = 0;
      for (const g of big) {
        chunks.push(segs.slice(s0, g.i));
        s0 = g.i;
      }
      chunks.push(segs.slice(s0));
    } else {
      // توزيع نسبي على كامل زمن الكلام
      const totalW = lines.reduce((a, l) => a + l.reduce((b, w) => b + weightOf(w), 0), 0);
      const voicedTotal = segs.reduce((a, s) => a + s[1] - s[0], 0);
      chunks = [];
      let acc = 0;
      for (const l of lines) {
        const lw = l.reduce((b, w) => b + weightOf(w), 0);
        chunks.push({ v0: (acc / totalW) * voicedTotal, v1: ((acc + lw) / totalW) * voicedTotal });
        acc += lw;
      }
      chunks = chunks.map((c) => sliceVoiced(segs, c.v0, c.v1));
    }
    return lines.map((words, li) => {
      const ch = chunks[li] && chunks[li].length ? chunks[li] : [[segs[0][0], segs[0][0] + 0.5]];
      const vt = ch.reduce((a, s) => a + s[1] - s[0], 0);
      const W = words.reduce((a, w) => a + weightOf(w), 0) || 1;
      let acc = 0;
      return words.map((w) => {
        const v0 = (acc / W) * vt;
        acc += weightOf(w);
        const v1 = (acc / W) * vt;
        return { start: mapVoiced(ch, v0), end: mapVoiced(ch, v1 - 0.001) };
      });
    });
  }

  function sliceVoiced(segs, v0, v1) {
    const out = [];
    let acc = 0;
    for (const s of segs) {
      const d = s[1] - s[0];
      const a = Math.max(v0, acc), b = Math.min(v1, acc + d);
      if (b > a) out.push([s[0] + (a - acc), s[0] + (b - acc)]);
      acc += d;
    }
    return out;
  }

  function mapVoiced(segs, v) {
    let acc = 0;
    for (const s of segs) {
      const d = s[1] - s[0];
      if (v <= acc + d) return s[0] + Math.max(0, v - acc);
      acc += d;
    }
    const last = segs[segs.length - 1];
    return last[1];
  }

  KS.voiceover = { decode, decodeOffline, analyze, align };
})();
