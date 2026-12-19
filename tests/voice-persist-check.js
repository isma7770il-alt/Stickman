/*
 * فحص حفظ الملف الصوتي في ذاكرة المتصفح.
 * Run: node tests/voice-persist-check.js   (needs Playwright + Chromium)
 * Uploads a voice file, reopens the page and checks it is restored without uploading again,
 * changes it to another file, then deletes it and checks it stays deleted.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };

// ملف WAV فيه "كلام" (نغمات) تفصل بينها فترات صمت، مثل جمل السيناريو
function makeWav(seconds, freq) {
  const sr = 22050, n = Math.floor(sr * seconds);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const talking = (t % 1.2) < 0.8;
    const v = talking ? Math.sin(2 * Math.PI * freq * t) * 0.5 * (0.6 + 0.4 * Math.sin(2 * Math.PI * 5 * t)) : 0;
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  return buf;
}

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/index.html';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPad Pro 11 landscape'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let failed = 0;
  const check = (name, ok, info) => {
    if (!ok) failed++;
    console.log((ok ? 'PASS ' : 'FAIL ') + name, info ? JSON.stringify(info) : '');
  };
  const state = () => page.evaluate(() => ({
    mode: KS.app.audio.voiceMode,
    hasBuffer: !!KS.app.audio.voiceBuffer,
    name: KS.app.debug.voiceFile ? KS.app.debug.voiceFile.name : null,
    saved: KS.app.debug.voiceFile ? KS.app.debug.voiceFile.saved : null,
    status: document.getElementById('voiceStatus').textContent,
    info: document.getElementById('audioInfo').textContent,
    removeVisible: !document.getElementById('btnVoiceRemove').hidden,
    upload: document.getElementById('btnVoiceUpload').textContent,
  }));
  const open = async () => {
    await page.goto(url);
    await page.waitForTimeout(1500);
  };
  const waitSaved = () => page.waitForFunction(() => KS.app.debug.voiceFile && KS.app.debug.voiceFile.saved === true, null, { timeout: 8000 }).catch(() => {});
  // أسماء عربية مثل ملفات الآيباد الحقيقية (تُمرَّر كبيانات: أداة الاختبار لا تقرأ مسارات عربية من القرص)
  const fileA = { name: 'صوتي-الأول.wav', mimeType: 'audio/wav', buffer: makeWav(6, 220) };
  const fileB = { name: 'تسجيل-جديد.wav', mimeType: 'audio/wav', buffer: makeWav(4, 330) };

  try {
    // 1) أول فتح: صامت
    await open();
    let s = await state();
    check('starts silent with nothing saved', s.mode === 'none' && !s.removeVisible, s);

    // 2) رفع ملف: يعمل ويُحفظ
    await page.setInputFiles('#audioFile', fileA);
    await waitSaved();
    s = await state();
    check('upload works and is saved', s.mode === 'file' && s.saved === true && s.name === 'صوتي-الأول.wav' && s.removeVisible && s.info.includes('محفوظ'), s);

    // 3) إعادة فتح الصفحة: يرجع الصوت بدون رفع
    await open();
    s = await state();
    check('restored after reopening', s.mode === 'file' && s.hasBuffer && s.name === 'صوتي-الأول.wav' && s.saved === true && s.upload === 'تغيير الملف الصوتي', s);

    // 4) التشغيل يعمل مع الصوت المسترجع
    await page.tap('#bigPlay');
    await page.waitForTimeout(2600);
    const play = await page.evaluate(() => ({ t: KS.app.debug.t, counter: document.getElementById('tCur').textContent }));
    check('plays with restored voice', play.t > 2.2 && play.t < 3.0 && play.counter === '0:02', play);
    await page.evaluate(() => KS.app.debug.pause());

    // 5) فيديو جديد: الصوت يبقى
    await page.click('#tab-btn-script');
    await page.click('#btnBlank');
    await page.waitForTimeout(400);
    s = await state();
    check('kept for a new video', s.mode === 'file' && s.name === 'صوتي-الأول.wav', s);

    // 6) تغيير الملف: الجديد يحل محل القديم ويبقى بعد إعادة الفتح
    await page.setInputFiles('#audioFile', fileB);
    await waitSaved();
    await open();
    s = await state();
    check('change replaces the saved file', s.mode === 'file' && s.name === 'تسجيل-جديد.wav', s);

    // 7) الحذف يطلب تأكيداً: "إلغاء" لا يحذف
    await page.click('#tab-btn-audio');
    page.once('dialog', (d) => d.dismiss());
    await page.click('#btnVoiceRemove');
    await page.waitForTimeout(300);
    s = await state();
    check('cancel keeps the voice', s.mode === 'file' && s.name === 'تسجيل-جديد.wav', s);

    // 8) تأكيد الحذف: يُحذف ولا يرجع بعد إعادة الفتح
    page.once('dialog', (d) => d.accept());
    await page.click('#btnVoiceRemove');
    await page.waitForTimeout(500);
    s = await state();
    check('delete returns to silent', s.mode === 'none' && !s.removeVisible, s);
    await open();
    s = await state();
    check('stays deleted after reopening', s.mode === 'none' && !s.hasBuffer && !s.removeVisible, s);

    check('no page errors', errors.length === 0, errors.slice(0, 3));

    // 9) تصفح خاص / ذاكرة غير متاحة: الصوت يعمل في هذه الزيارة مع تنبيه واضح وبدون أخطاء
    const ctx2 = await browser.newContext({ ...devices['iPad Pro 11 landscape'] });
    await ctx2.addInitScript(() => {
      Object.defineProperty(window, 'indexedDB', { get() { throw new Error('blocked'); } });
    });
    const p2 = await ctx2.newPage();
    const errors2 = [];
    p2.on('pageerror', (e) => errors2.push(e.message));
    await p2.goto(url);
    await p2.waitForTimeout(1500);
    await p2.setInputFiles('#audioFile', fileA);
    await p2.waitForFunction(() => KS.app.debug.voiceFile && KS.app.debug.voiceFile.saved === false, null, { timeout: 8000 }).catch(() => {});
    const s2 = await p2.evaluate(() => ({ mode: KS.app.audio.voiceMode, saved: KS.app.debug.voiceFile && KS.app.debug.voiceFile.saved, info: document.getElementById('audioInfo').textContent }));
    check('no storage: works this visit and warns', s2.mode === 'file' && s2.saved === false && s2.info.includes('لم نستطع حفظه') && errors2.length === 0, s2);
    await ctx2.close();
  } catch (e) {
    failed++;
    console.log('FAIL crashed', e.message);
  }
  await browser.close();
  server.close();
  console.log(failed ? failed + ' check(s) FAILED' : 'ALL PASS');
  process.exit(failed ? 1 : 0);
});
