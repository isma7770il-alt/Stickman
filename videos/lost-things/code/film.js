// كل اللي ضاع… رجع! The episode, 1920x1080, 60 fps. Scenes: part1.js to part4.js; times: timing.json (voice.py); places: plates/ (bake.js).
// Usage: node film.js OUT.mp4 [part]                 the picture without sound (all of it, or one part)
//        node film.js --stills DIR [1,2,5]           a picture every 1.1 s, for review
//        node film.js --words                        is any word on screen cut by the edge?
const path = require('path'), fs = require('fs'), os = require('os'), { spawn, execFileSync } = require('child_process'), { chromium } = require('playwright');
const { setNow, setTalk } = require('../../karak-power/code/lib'), K = require('./kit'), { W, H, DEFS, cl, wob, put, txt, setOther } = K, SIZE = require('./plates/size.json');
const SCENES = Object.assign({}, ...[1, 2, 3, 4].filter((n) => fs.existsSync(`${__dirname}/part${n}.js`)).map((n) => require(`./part${n}`))), FPS = 60, T = require('./timing.json').scenes, b64 = (f) => fs.readFileSync(path.resolve(__dirname, f)).toString('base64');
const bare = (w) => w.replace(/[^\u0621-\u064A]/g, '');
const small = new Set(['في', 'على', 'من', 'لو', 'ما', 'يا', 'إلا', 'عشان', 'لين', 'ولا', 'كل', 'اللي', 'مو', 'لا', 'إذا', 'ومن', 'بس', 'وما', 'كأنها', 'وكل', 'آخر', 'أول', 'كنت', 'بين', 'متى', 'قبل', 'مع', 'وفي', 'وحتى', 'أيام', 'نفس', 'فردة', 'طول', 'لأول', 'لأيام', 'أقول', 'دقيت']);
for (const s of T) { const find = (w, n) => { const m = s.words.filter((x) => bare(x[0]) === bare(w)); if (!m[n - 1]) throw new Error(`scene ${s.n}: no word ${w}`); return m[n - 1]; }; s.at = (w, n = 1) => find(w, n)[1]; s.at.end = (w, n = 1) => find(w, n)[2];
  const ph = []; let c = []; for (const w of s.words) { c.push(w); if (/[.؟!…:،]$/.test(w[0])) { ph.push(c); c = []; } } if (c.length) ph.push(c);
  const J = []; for (const p of ph) { const q = J.at(-1); if (q && !/[.؟!…:]$/.test(q.at(-1)[0]) && q.length + p.length <= 5) q.push(...p); else J.push([...p]); }
  s.caps = []; const split = (p) => { if (p.length <= 5) { s.caps.push(p); return; } let k = Math.ceil(p.length / 2); while (k > 1 && small.has(p[k - 1][0])) k--; split(p.slice(0, k)); split(p.slice(k)); }; J.forEach(split);
  s.caps = s.caps.map((k, i) => ({ t: k[0][1] - .05, end: Math.min(s.caps[i + 1] ? s.caps[i + 1][0][1] - .05 : 1e9, k.at(-1)[2] + .5), text: k.map((x) => x[0]).join(' ').replace(/[.،:]+$/, '') })); }
// Who says what, from this word to that one [word, which time]. Everything else is the narrator, and mouths stay closed.
const LINES = { 4: [['me', 'وين', 'الأشياء']], 6: [['me', 'أكيد', 'الجيران']], 10: [['me', 'يلا', 'بعد']], 13: [['me', 'أنا', 'غني']], 19: [['me', 'خلاص', 'الزايد']], 25: [['salem', 'كانت', 'جزاء'], ['me', 'ما', 'جزاء', 1, 2]], 32: [['granny', 'كبرت', 'يأكلونك']], 34: [['me', 'جدتي', 'مني'], ['granny', 'أنا', 'أنا', 1, 3]], 35: [['me', 'وش', 'هو'], ['granny', 'رحت', 'السلامة']], 37: [['salem', 'دق', 'تغير']], 38: [['me', 'لا', 'تروحين'], ['granny', 'اللي', 'حطيته']], 39: [['granny', 'مع', 'ولدي']], 42: [['salem', 'ألو', 'ألو'], ['me', 'سالم', 'جزاء']], 43: [['me', 'لو', 'التعليقات']] };
for (const s of T) s.lines = (LINES[s.n] || []).map(([who, a, b, i = 1, k = 1]) => [who, s.at(a, i), s.at.end(b, k)]);
const caption = (s, t) => { const c = s.caps.find((x) => t >= x.t && t < x.end); return c ? put(960, 1012, .92 + .08 * cl((t - c.t) / .1), 0, txt(0, 0, 64, c.text, '#fff', 20)) : ''; };
function frame(time) {
  const s = T.findLast((x) => x.start <= time + 1e-6) || T[0], t = time - s.start, l = s.lines.find(([, a, b]) => t >= a - .04 && t <= b + .03), v = l ? s.mouth[Math.round(t * 30)] || 0 : 0;
  setNow(time); setTalk(l && l[0] === 'me' ? v : 0); setOther(l && l[0] !== 'me' ? l[0] : '', v);
  const f = SCENES[s.n](t, s.dur, s.at), c = { x: 960, y: 540, z: 1, r: 0, ...f.cam }, ct = f.cutT ?? t;
  c.z *= 1.035 + .007 * ct + (f.soft ? 0 : .045 * (1 - cl(ct / .28)) ** 2); c.x += wob(time, .21, 8); c.y += wob(time, .33, 5, 1); c.r += wob(time, .17, .25, 2);
  // Keep the camera inside the drawn place.
  const hw = 960 / c.z, hh = 540 / c.z; if (!f.free) { c.x = cl(c.x, -225 + hw, 2145 - hw); c.y = cl(c.y, -122 + hh, 1202 - hh); }
  return { cam: `translate(960px,540px) rotate(${c.r}deg) scale(${c.z}) translate(${-c.x}px,${-c.y}px)`, L: f.L, ct, over: (f.over || '') + (f.nocap ? '' : caption(s, t)) };
}
const IMGS = Object.keys(SIZE), CSS = 'position:absolute;left:0;top:0;transform-origin:0 0;';
async function open(b) {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.setContent(`<style>@font-face{font-family:Cairo;src:url(data:font/woff2;base64,${b64('../../../fonts/Cairo-Variable.woff2')})}*{margin:0}body{overflow:hidden;background:#111}text{font-family:Cairo}svg{overflow:visible}</style><svg width="0" height="0" style="position:absolute">${DEFS}<text>ا</text></svg><div id="cam" style="${CSS}width:${W}px;height:${H}px"></div><svg id="over" style="${CSS}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" direction="rtl"></svg>`);
  await p.evaluate(async ({ IM, SIZE, CSS }) => {
    const cam = document.getElementById('cam'), pool = {}; window.last = {};
    for (const [n, d] of Object.entries(IM)) { const i = new Image(); i.src = 'data:image/png;base64,' + d; i.style.cssText = CSS + `width:${SIZE[n][2]}px;height:${SIZE[n][3]}px;display:none`; await i.decode(); cam.appendChild(i); pool['img:' + n] = [i]; }
    await document.fonts.load('900 40px Cairo', 'ا');
    const make = (k) => { const [kind, n] = k.split(':'); let e; if (kind === 'img') e = pool[k][0].cloneNode(); else if (kind === 'svg') { e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('viewBox', '0 0 1920 1080'); e.setAttribute('width', 1920); e.setAttribute('height', 1080); e.setAttribute('direction', 'rtl'); e.style.cssText = CSS; } else { e = document.createElement('div'); e.style.cssText = CSS + `left:-240px;top:-135px;width:2400px;height:1350px;mix-blend-mode:${kind === 'mul' ? 'multiply' : 'screen'}`; } cam.appendChild(e); return e; };
    window.show = async (f) => { cam.style.transform = f.cam; const used = {}, wait = [];
      f.L.forEach((l, z) => { const k = l[0] === 'img' ? 'img:' + l[1] : l[0] + ':', i = used[k] = (used[k] ?? -1) + 1, a = pool[k] || (pool[k] = []); if (!a[i]) { a[i] = make(k); if (l[0] === 'img') wait.push(a[i].decode()); } const e = a[i], s = e.style; s.display = ''; s.zIndex = z;
        if (l[0] === 'img') { const o = l[2] || {}; s.transform = `translate(${o.x || 0}px,${o.y || 0}px) rotate(${o.r || 0}deg) scale(${o.s || 1})`; s.opacity = o.o ?? 1; } else if (l[0] === 'svg') { if (e._h !== l[1]) { e.innerHTML = l[1]; e._h = l[1]; } } else { if (e._h !== l[1]) { s.background = l[1]; e._h = l[1]; } s.opacity = l[2] ?? 1; } });
      for (const [k, a] of Object.entries(pool)) a.forEach((e, i) => { if (i > (used[k] ?? -1)) e.style.display = 'none'; }); document.getElementById('over').innerHTML = f.over; if (wait.length) await Promise.all(wait); };
  }, { IM: Object.fromEntries(IMGS.map((n) => [n, b64(`plates/${n}.png`)])), SIZE, CSS }); return p;
}
const draw = async (p, t, q = 94) => { await p.evaluate((f) => window.show(f), frame(t)); return p.screenshot({ type: 'jpeg', quality: q }); };
if (require.main === module) (async () => {
  const b = await chromium.launch(), A = process.argv, END = T.at(-1).start + T.at(-1).dur, NP = 4;
  if (A[2] === '--stills') { fs.mkdirSync(A[3], { recursive: true }); const only = A[4] ? A[4].split(',').map(Number) : Object.keys(SCENES).map(Number), jobs = T.filter((s) => only.includes(s.n)).flatMap((s) => { const m = Math.max(3, Math.round(s.dur / 1.1)); return Array.from({ length: m }, (_, j) => [s.start + s.dur * (j + .5) / m, `${String(s.n).padStart(2, '0')}-${String(j).padStart(2, '0')}.jpg`]); }); const t0 = Date.now();
    await Promise.all([0, 1, 2, 3].map(async (k) => { const p = await open(b); for (let i = k; i < jobs.length; i += 4) fs.writeFileSync(path.join(A[3], jobs[i][1]), await draw(p, jobs[i][0])); })); console.log(jobs.length, 'stills', ((Date.now() - t0) / 1000).toFixed(1), 's'); await b.close(); return; }
  if (A[2] === '--at') { fs.mkdirSync(A[3], { recursive: true }); const jobs = JSON.parse(fs.readFileSync(A[4])); await Promise.all([0, 1, 2, 3].map(async (k) => { const p = await open(b); for (let i = k; i < jobs.length; i += 4) fs.writeFileSync(path.join(A[3], `${String(i).padStart(3, '0')}.jpg`), await draw(p, jobs[i][1])); })); await b.close(); return; }
  if (A[2] === '--words') { const bad = {}; await Promise.all([0, 1, 2, 3].map(async (k) => { const p = await open(b); for (let i = k; i * .3 < END; i += 4) { const time = i * .3, s = T.findLast((x) => x.start <= time);
    for (const [w, cut] of await p.evaluate(async (f) => { await window.show(f); return [...document.querySelectorAll('#cam svg, #over')].filter((e) => e.style.display !== 'none').flatMap((e) => [...e.querySelectorAll('text')]).map((e) => { const r = e.getBoundingClientRect(), n = r.height * .2; return [e.textContent, Math.round(Math.max(-r.left, r.right - 1920, -r.top - n, r.bottom - 1080 - n)), r.right > 0 && r.left < 1920 && r.bottom > 0 && r.top < 1080 && r.width > 60]; }).filter((x) => x[1] > 0 && x[2]); }, frame(time))) { const q = s.n + ' ' + w, o = bad[q] || (bad[q] = { cut: 0, from: +(time - s.start).toFixed(1), n: 0 }); o.cut = Math.max(o.cut, cut); o.n++; } } })); for (const [k, o] of Object.entries(bad)) console.log('scene', k, '| cut', o.cut, 'px | from', o.from, 's |', o.n, 'looks'); console.log('words checked'); await b.close(); return; }
  const out = path.resolve(A[2]), part = +A[3] || 0, P4 = [0, 11, 20, 29, 43], t0 = part ? T[P4[part - 1]].start : 0, t1 = part ? T[P4[part] - 1].start + T[P4[part] - 1].dur : END, N0 = Math.round(t0 * FPS), N1 = Math.round(t1 * FPS), parts = [], began = Date.now();
  await Promise.all(Array.from({ length: NP }, async (_, k) => { const p = await open(b), f = out.replace(/\.mp4$/, `-k${k}.mp4`); parts[k] = f; const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', f], { stdio: ['pipe', 'inherit', 'inherit'] });
    const a = N0 + Math.floor((N1 - N0) * k / NP), z = N0 + Math.floor((N1 - N0) * (k + 1) / NP); for (let i = a; i < z; i++) { if (!ff.stdin.write(await draw(p, i / FPS))) await new Promise((r) => ff.stdin.once('drain', r)); if (!k && (i - a) % 300 === 0) console.log(Math.round(100 * (i - a) / (z - a)) + '%', ((Date.now() - began) / 1000).toFixed(0) + 's'); } ff.stdin.end(); await new Promise((r) => ff.on('close', r)); }));
  await b.close(); const list = out + '.txt'; fs.writeFileSync(list, parts.map((f) => `file '${f}'`).join('\n')); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out]); [list, ...parts].forEach((f) => fs.unlinkSync(f)); console.log('video', N1 - N0, 'frames');
})();
module.exports = { T, frame };
