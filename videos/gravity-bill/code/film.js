// The long episode, 1920x1080, 60 fps. Scenes live in film-partN.js; times come from film-timing.json (film-timing.py).
// Usage: node film.js 1 OUT.mp4         part 1, without sound
//        node film.js 1 --stills DIR    a picture every 1.25 s, for review; add 2,5 for those scenes only
const path = require('path'), fs = require('fs'), os = require('os'), { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { setNow, setTalk } = require('../../karak-power/code/lib');
const { setOther, W, H, DEFS, cl, wob, put, txt } = require('./film-kit');
const PART = process.argv[2], SCENES = require(`./film-part${PART}`), FPS = 60, NS = Object.keys(SCENES).map(Number);
const T = require('./film-timing.json').scenes.filter((s) => NS.includes(s.n)), T0 = T[0].start; T.forEach((s) => { s.start -= T0; });
const b64 = (f) => fs.readFileSync(path.resolve(__dirname, f)).toString('base64');
const PLACES = ['room', 'window', 'street', 'moon', 'ropes'];
const bare = (w) => w.replace(/[^\u0621-\u064A]/g, '');
for (const s of T) { s.at = (w, n = 1) => { const m = s.words.filter((x) => bare(x[0]) === bare(w)); if (!m[n - 1]) throw new Error(`scene ${s.n}: no word ${w}`); return m[n - 1][1]; };
  // Subtitles: one phrase at a time; a long phrase is split evenly, and never right after a small word like في or لو.
  const small = new Set(['في', 'على', 'من', 'لو', 'ما', 'يا', 'إلا', 'عشان', 'لين', 'ولا', 'هي', 'هو', 'أنت', 'كل', 'اللي', 'مو', 'لا', 'وإذا', 'إذا', 'وكل', 'ومن', 'ليش', 'أول', 'فيه', 'له', 'وأنت', 'راح', 'أي', 'بس', 'وسط']);
  const phrases = []; let c = []; for (const w of s.words) { c.push(w); if (/[.؟!…:،]$/.test(w[0])) { phrases.push(c); c = []; } } if (c.length) phrases.push(c);
  const joined = []; for (const p of phrases) { const q = joined.at(-1); if (q && !/[.؟!]$/.test(q.at(-1)[0]) && q.length + p.length <= 5) q.push(...p); else joined.push([...p]); }
  s.caps = []; const split = (p) => { if (p.length <= 5) { s.caps.push(p); return; } let k = Math.ceil(p.length / 2); while (k > 1 && small.has(p[k - 1][0])) k--; split(p.slice(0, k)); split(p.slice(k)); }; joined.forEach(split);
  s.caps = s.caps.map((k, i) => ({ t: k[0][1] - .05, end: s.caps[i + 1] ? s.caps[i + 1][0][1] - .05 : k.at(-1)[2] + .3, text: k.map((x) => x[0]).join(' ').replace(/[.،:]+$/, '') })); }
// Stiko's own lines, from this word to the end of that one. Everything else is told about him, with his mouth closed.
const SPEAK = { 3: [['تعال', 'للبداية']], 6: [['خلني', 'لك']], 12: [['بسيطة', 'أسبح']], 16: [['أنا', 'فوق'], ['لا', 'فوق', 2]], 17: [['ما', 'عندي']], 22: [['أنا', 'المقلوبة']], 40: [['ليش', 'تعرفوني']], 43: [['أوعدك', 'عليها']], 53: [['الأخير', 'الأخير']], 55: [['لحظة', 'دفعت']], 56: [['طيب', 'ببلاش']], 65: [['ادفع', 'ادفع'], ['كيف', 'معك']], 68: [['وعدتك', 'تركضين']], 78: [['لو', 'التعليقات']] };
// Everyone else's lines: who, from this word to that one, and which time each word is said.
const OTHERS = { 6: [['boss', 'الجاذبية', 'الأرض']], 11: [['duck', 'ويك', 'ويك']], 16: [['man', 'وينك', 'وينك'], ['man', 'ترقيت', 'ترقيت']], 17: [['man', 'يا', 'طيران'], ['man', 'أجل', 'الشباك']], 21: [['man', 'صباح', 'الخير']], 22: [['man', 'عمي', 'مقلوب'], ['man', 'أمي', 'فاتورتك']], 29: [['jaber', 'ما', 'بكاب']], 30: [['jaber', 'اربط', 'ماسكها']], 34: [['rich', 'آسف', 'طايرين']], 40: [['elder', 'يا', 'بعض']], 41: [['noura', 'أنا', 'كيف']], 53: [['man', 'أي', 'دور'], ['man', 'واضح', 'واضح']], 54: [['boss', 'تأخرت', 'ريال']], 56: [['boss', 'الباقة', 'علي'], ['boss', 'عشان', 'الباقة', 1, 2]], 60: [['boss', 'لا', 'بيصير']], 65: [['boss', 'فيه', 'بريال'], ['boss', 'ما', 'معي'], ['boss', 'كله', 'أقساط']], 68: [['noura', 'بترجع', 'بترجع']], 76: [['duck', 'ويك', 'ويك']] };
const MOUTH = fs.existsSync(path.join(__dirname, 'film-mouth.json')) ? require('./film-mouth.json') : {};
for (const s of T) s.talk = (SPEAK[s.n] || []).map(([a, b, k = 1]) => [s.at(a), s.words.filter((x) => bare(x[0]) === bare(b))[k - 1][2]]);
for (const s of T) s.other = (OTHERS[s.n] || []).map(([who, a, b, i = 1, k = 1]) => { const z = s.words.filter((x) => bare(x[0]) === bare(b))[k - 1]; if (!z) throw new Error(`scene ${s.n}: no word ${b}`); return [who, s.at(a, i), z[2]]; });
const talk = (s, t) => s.talk.some(([a, b]) => t >= a - .03 && t <= b + .03) ? (MOUTH[s.n] || [])[Math.round(t * 30)] || 0 : 0;
const caption = (s, t) => { const c = s.caps.find((x) => t >= x.t && t < x.end); return c ? put(960, 1010, .92 + .08 * cl((t - c.t) / .1), 0, txt(0, 0, 66, c.text, '#fff', 20)) : ''; };
function frame(time) {
  let i = T.findIndex((s) => time < s.start + s.dur); if (i < 0) i = T.length - 1; const s = T[i], t = time - s.start; setNow(time); setTalk(talk(s, t));
  const o = s.other.find(([, a, b]) => t >= a - .1 && t <= b + .03); setOther(o ? o[0] : '', o ? (MOUTH[s.n] || [])[Math.round(t * 30)] || 0 : 0);
  const f = SCENES[s.n](t, s.dur, s.at), c = { x: 960, y: 540, z: 1, r: 0, ...f.cam };
  // The camera never stops: a slow push, a light float, and a small punch at every cut.
  c.z *= 1.03 + .006 * t + (f.soft ? 0 : .05 * (1 - cl(t / .28)) ** 2); c.x += wob(time, .31, 9); c.y += wob(time, .43, 6, 1); c.r += wob(time, .23, .3, 2);
  return { plate: f.plate || '', cam: `translate(960px,540px) rotate(${c.r}deg) scale(${c.z}) translate(${-c.x}px,${-c.y}px)`, back: f.back || '', front: DEFS + (f.front || ''), over: DEFS + (f.over || '') + caption(s, t) };
}
async function open(b) {
  const p = await b.newPage({ viewport: { width: W, height: H } }), L = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:visible`;
  const svg = (id, x = '') => `<svg id="${id}" style="${L}" viewBox="0 0 ${W} ${H}" direction="rtl">${x}</svg>`;
  await p.setContent(`<style>@font-face{font-family:Cairo;src:url(data:font/woff2;base64,${b64('../../../fonts/Cairo-Variable.woff2')})}*{margin:0}body{overflow:hidden;background:#111}text{font-family:Cairo}</style><div id="cam" style="${L};transform-origin:0 0">${svg('back')}${PLACES.map((n) => `<img id="p-${n}" style="${L};display:none" src="data:image/png;base64,${b64('places-wide/' + n + '.png')}">`).join('')}${svg('front')}</div>${svg('over', '<text font-size="9">ا</text>')}`);
  await p.evaluate(() => Promise.all([document.fonts.load('900 40px Cairo', 'ا'), ...[...document.images].map((i) => i.decode())])); return p;
}
const draw = async (p, t, q = 93) => { await p.evaluate((f) => { document.getElementById('cam').style.transform = f.cam; for (const k of ['back', 'front', 'over']) document.getElementById(k).innerHTML = f[k]; for (const i of document.images) i.style.display = i.id === 'p-' + f.plate ? '' : 'none'; }, frame(t)); return p.screenshot({ type: 'jpeg', quality: q }); };
(async () => {
  const b = await chromium.launch(), end = T.at(-1).start + T.at(-1).dur;
  if (process.argv[3] === '--words') { // every word drawn on screen, four times a second: is any of it cut by the edge?
    const b = await chromium.launch(), p = await open(b), end = T.at(-1).start + T.at(-1).dur, bad = {};
    for (let time = 0; time < end; time += .25) { const s = T.findLast((x) => x.start <= time), f = frame(time);
      for (const [w, cut] of await p.evaluate((f) => { document.getElementById('cam').style.transform = f.cam; for (const k of ['back', 'front', 'over']) document.getElementById(k).innerHTML = f[k];
        return [...document.querySelectorAll('text')].map((e) => { const r = e.getBoundingClientRect(), n = r.height * .2; return [e.textContent, Math.round(Math.max(-r.left, r.right - 1920, -r.top - n, r.bottom - 1080 - n)), r]; }).filter(([, c, r]) => c > 0 && r.right > 0 && r.left < 1920 && r.bottom > 0 && r.top < 1080 && r.width > 20).map(([w, c]) => [w, c]); }, f)) { const k = s.n + ' ' + w, o = bad[k] || (bad[k] = { cut: 0, from: +(time - s.start).toFixed(2), n: 0 }); o.cut = Math.max(o.cut, cut); o.n++; } }
    for (const [k, o] of Object.entries(bad)) console.log('scene', k, '| cut', o.cut, 'px | from', o.from, 's |', o.n * .25, 's'); console.log('words checked'); await b.close(); return; }
  if (process.argv[3] === '--stills') { const dir = process.argv[4]; fs.mkdirSync(dir, { recursive: true }); const only = process.argv[5] ? process.argv[5].split(',').map(Number) : NS, jobs = T.filter((s) => only.includes(s.n)).flatMap((s) => { const m = Math.max(4, Math.round(s.dur / 1.25)); return Array.from({ length: m }, (_, j) => [s.start + s.dur * (j + .5) / m, `${String(s.n).padStart(2, '0')}-${String(j).padStart(2, '0')}.jpg`]); });
    await Promise.all([0, 1, 2, 3].map(async (k) => { const p = await open(b); for (let i = k; i < jobs.length; i += 4) fs.writeFileSync(path.join(dir, jobs[i][1]), await draw(p, jobs[i][0])); })); await b.close(); return; }
  const out = path.resolve(process.argv[3]), N = Math.round(end * FPS), K = Math.max(2, Math.min(4, os.cpus().length)), parts = [];
  await Promise.all(Array.from({ length: K }, async (_, k) => { const p = await open(b), f = out.replace(/\.mp4$/, `-part${k}.mp4`); parts[k] = f;
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', f], { stdio: ['pipe', 'inherit', 'inherit'] });
    const a = Math.floor(N * k / K), z = Math.floor(N * (k + 1) / K);
    for (let i = a; i < z; i++) { if (!ff.stdin.write(await draw(p, i / FPS))) await new Promise((r) => ff.stdin.once('drain', r)); if (!k && i % 300 === 0) console.log('progress', Math.round(100 * i / z) + '%'); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); }));
  await b.close(); const list = out + '.txt'; fs.writeFileSync(list, parts.map((f) => `file '${f}'`).join('\n')); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out]); [list, ...parts].forEach((f) => fs.unlinkSync(f)); console.log('video', N, 'frames', end.toFixed(1), 's');
})();
