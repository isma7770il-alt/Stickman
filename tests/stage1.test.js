// End-to-end test of Stage 1 in Chromium, with iPad screen sizes and touch.
//
// Run from the project folder:
//   python3 -m http.server 8123 --bind 127.0.0.1 &
//   LANG=C.UTF-8 node tests/stage1.test.js
//
// LANG=C.UTF-8 matters: without a UTF-8 locale, Chromium on Linux renames
// downloads with Arabic names to "download", and the backup test fails.
// Screenshots are saved to $SHOTS_DIR (default: a temporary folder).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');

const BASE = process.env.STUDIO_URL || 'http://127.0.0.1:8123/';
const OUT = process.env.SHOTS_DIR || path.join(os.tmpdir(), 'stickman-shots');
fs.mkdirSync(OUT, { recursive: true });

const results = [];
function check(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition) });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? `  [${detail}]` : ''}`);
}

function watchErrors(page, errors) {
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`));
  page.on('response', (r) => r.status() >= 400 && errors.push(`HTTP ${r.status()}: ${r.url()}`));
}

async function smallTargets(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('button, a.btn, .nav-link, .project-chip, .sheet-item, .section-tile')]
      .filter((el) => el.offsetParent !== null || el.closest('dialog[open]'))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && (r.height < 44 || r.width < 44))
      .map(({ el, r }) => `${el.textContent.trim().slice(0, 20) || el.getAttribute('aria-label')} ${Math.round(r.width)}x${Math.round(r.height)}`),
  );
}

async function factValue(page, label) {
  return page.evaluate((l) => {
    const fact = [...document.querySelectorAll('.current-panel .fact')].find((f) => f.querySelector('dt').textContent === l);
    return fact?.querySelector('dd').textContent ?? null;
  }, label);
}

async function noHorizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

async function storedIds(page) {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('stickman-studio');
        req.onsuccess = () => {
          const all = req.result.transaction('projects').objectStore('projects').getAll();
          all.onsuccess = () => {
            resolve(all.result.map((p) => p.id));
            req.result.close();
          };
        };
        req.onerror = () => reject(req.error);
      }),
  );
}

const exactCard = (page, name) =>
  page.locator('.project-card').filter({ has: page.locator('.project-name', { hasText: new RegExp(`^${name.replace(/[()]/g, '\\$&')}$`) }) });

async function openMenuFor(page, name) {
  await exactCard(page, name).locator('button[aria-label^="خيارات المشروع"]').click();
  await page.waitForSelector('dialog.dialog-sheet[open]');
}

(async () => {
  const browser = await chromium.launch();

  // ================= iPad landscape =================
  const context = await browser.newContext({ ...devices['iPad Pro 11 landscape'], acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  watchErrors(page, errors);

  await page.goto(BASE);
  await page.waitForSelector('.page-title');
  await page.evaluate(() => document.fonts.ready);

  check('Dashboard loads', (await page.textContent('.page-title')) === 'لوحة التحكم');
  check('Page is Arabic right-to-left', await page.evaluate(() => document.documentElement.dir === 'rtl' && document.documentElement.lang === 'ar'));
  check('Cairo font is loaded and used', await page.evaluate(() =>
    [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Cairo' && f.status === 'loaded') &&
    getComputedStyle(document.body).fontFamily.startsWith('Cairo')));
  check('Empty state is shown', await page.isVisible('.empty-title'));
  check('Navigation has all 10 sections', (await page.$$('.nav-link')).length === 10);
  check('8 later sections are marked "soon"', (await page.$$('.nav-link .badge-soon')).length === 8);
  check('Sidebar labels fit on one line', await page.evaluate(() => [...document.querySelectorAll('.nav-label')].every((l) => l.getBoundingClientRect().height < 34 && l.scrollWidth <= l.clientWidth)));
  check('Sidebar is on the right side', await page.evaluate(() => document.getElementById('sidebar').getBoundingClientRect().left > window.innerWidth / 2));
  check('Menu button hidden on wide screen', !(await page.isVisible('#menuBtn')));
  check('Tip about protecting projects is shown', await page.isVisible('.tip'));
  await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/01-dashboard-empty.png` });

  // ---- New project with validation ----
  await page.click('.header-actions a[href="#/new"]');
  await page.waitForSelector('#new-project-name');
  check('New project page title', (await page.textContent('.page-title')) === 'مشروع جديد');
  check('Vertical format selected by default', await page.isChecked('input[name="format"][value="vertical"]'));
  await page.click('form button[type="submit"]');
  check('Empty name shows an error', (await page.textContent('#new-project-name-error')).includes('اكتب اسمًا'));
  check('Focus moves to the name field', await page.evaluate(() =>
    document.activeElement?.id === 'new-project-name' && document.activeElement.getAttribute('aria-invalid') === 'true'));
  await page.fill('#new-project-name', 'أ'.repeat(81));
  await page.click('form button[type="submit"]');
  check('Too long name shows an error', (await page.textContent('#new-project-name-error')).includes('أطول من'));

  await page.fill('#new-project-name', 'مغامرة سالم في السوق');
  await page.tap('label.format-option:has(input[value="horizontal"])');
  check('Tap selects horizontal format', await page.isChecked('input[name="format"][value="horizontal"]'));
  await page.fill('#new-project-description', 'سالم يضيع في السوق ويحاول يرجع إلى البيت قبل المغرب.');
  check('Name error disappears while typing', !(await page.isVisible('#new-project-name-error')));
  await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/02-new-project.png` });
  await page.click('form button[type="submit"]');
  await page.waitForSelector('.current-panel');

  check('After creating: open project shown on dashboard', (await page.textContent('#current-title')) === 'مغامرة سالم في السوق');
  check('Top bar shows the open project', (await page.textContent('.project-chip .chip-text')) === 'مغامرة سالم في السوق');
  check('Horizontal format and size saved', (await factValue(page, 'المقاس')) === 'أفقي ١٦:٩' && (await factValue(page, 'الدقة')) === '١٩٢٠×١٠٨٠');
  check('Frame rate default is 30', (await page.textContent('.current-panel .facts')).includes('٣٠ إطارًا في الثانية'));
  check('One project card', (await page.$$('.project-card')).length === 1);
  check('Success message shown', (await page.textContent('#toasts')).includes('تم إنشاء مشروع'));

  // ---- Data survives a reload ----
  await page.reload();
  await page.waitForSelector('.current-panel');
  check('Project and "open" state survive a reload', (await page.textContent('#current-title')) === 'مغامرة سالم في السوق');

  // ---- Dismiss tip ----
  await page.click('.tip button');
  check('Tip hides after "فهمت"', !(await page.isVisible('.tip')));
  await page.reload();
  await page.waitForSelector('.current-panel');
  check('Tip stays hidden after reload', !(await page.isVisible('.tip')));

  // ---- Second project ----
  await page.goto(`${BASE}#/new`);
  await page.waitForSelector('#new-project-name');
  await page.fill('#new-project-name', 'لو اختفت الكهرباء يومًا كاملًا');
  await page.click('form button[type="submit"]');
  await page.waitForSelector('.current-panel');
  await page.waitForFunction(() => document.querySelectorAll('.project-card').length === 2);
  check('Two projects listed', true);
  check('Newest project listed first', (await page.textContent('.project-card .project-name')) === 'لو اختفت الكهرباء يومًا كاملًا');
  check('Only the open project has the "open" badge', (await page.$$('.badge-open')).length === 1);
  await page.waitForTimeout(500);
  await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/03-dashboard-projects.png`, fullPage: true });

  // ---- Switch open project ----
  await exactCard(page, 'مغامرة سالم في السوق').locator('button', { hasText: 'فتح' }).click();
  await page.waitForFunction(() => document.querySelector('#current-title')?.textContent === 'مغامرة سالم في السوق');
  check('Opening another project switches the open project', (await page.textContent('.project-chip .chip-text')) === 'مغامرة سالم في السوق');

  // ---- Edit through the action sheet ----
  await openMenuFor(page, 'مغامرة سالم في السوق');
  check('Action sheet has 4 actions', (await page.$$('dialog.dialog-sheet .sheet-item')).length === 4);
  await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/04-action-sheet.png` });
  await page.click('dialog.dialog-sheet .sheet-item:has-text("تعديل البيانات")');
  await page.waitForSelector('dialog[open] #edit-project-name');
  check('Edit dialog is prefilled', (await page.inputValue('#edit-project-name')) === 'مغامرة سالم في السوق' &&
    (await page.inputValue('#edit-project-description')).startsWith('سالم يضيع'));
  await page.fill('#edit-project-name', '   ');
  await page.click('dialog[open] button[value="save"]');
  check('Edit validation keeps the dialog open', (await page.isVisible('dialog[open]')) && (await page.isVisible('#edit-project-name-error')));
  await page.fill('#edit-project-name', 'مغامرة سالم في السوق الكبير');
  check('Edit: error disappears while typing', !(await page.isVisible('#edit-project-name-error')));
  await page.click('dialog[open] label.format-option:has(input[value="vertical"])');
  await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/05-edit-dialog.png` });
  check('Selected format card is highlighted, the other is not', await page.evaluate(() => {
    const card = (v) => getComputedStyle(document.querySelector(`dialog[open] input[value="${v}"] + .format-card`));
    return card('vertical').boxShadow !== 'none' && card('horizontal').boxShadow === 'none';
  }));
  await page.click('dialog[open] button[value="save"]');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  await page.waitForFunction(() => document.querySelector('#current-title')?.textContent === 'مغامرة سالم في السوق الكبير');
  check('Edit saved the new name', true);
  check('Edit saved the new format', (await factValue(page, 'المقاس')) === 'عمودي ٩:١٦' && (await factValue(page, 'الدقة')) === '١٠٨٠×١٩٢٠');
  check('Top bar updated after edit', (await page.textContent('.project-chip .chip-text')) === 'مغامرة سالم في السوق الكبير');

  // ---- Cancel edit changes nothing ----
  await openMenuFor(page, 'مغامرة سالم في السوق الكبير');
  await page.click('dialog.dialog-sheet .sheet-item:has-text("تعديل البيانات")');
  await page.waitForSelector('dialog[open] #edit-project-name');
  await page.fill('#edit-project-name', 'اسم لن يُحفظ');
  await page.click('dialog[open] button[value="cancel"]');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  check('Cancel in edit dialog keeps the old name', (await page.textContent('#current-title')) === 'مغامرة سالم في السوق الكبير');

  // ---- Duplicate ----
  await openMenuFor(page, 'مغامرة سالم في السوق الكبير');
  await page.click('dialog.dialog-sheet .sheet-item:has-text("إنشاء نسخة مكررة")');
  await page.waitForFunction(() => document.querySelectorAll('.project-card').length === 3);
  check('Duplicate created with "(نسخة)"', (await exactCard(page, 'مغامرة سالم في السوق الكبير (نسخة)').count()) === 1);

  // ---- Backup download ----
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    (async () => {
      await openMenuFor(page, 'مغامرة سالم في السوق الكبير');
      await page.click('dialog.dialog-sheet .sheet-item:has-text("تنزيل نسخة احتياطية")');
    })(),
  ]);
  const backupPath = `${OUT}/backup.json`;
  await download.saveAs(backupPath);
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  check('Backup file name', /^stickman-.+-\d{4}-\d{2}-\d{2}\.json$/.test(download.suggestedFilename()), download.suggestedFilename());
  check('Backup file content', backup.kind === 'stickman-studio/project' && backup.backupVersion === 1 &&
    backup.project.name === 'مغامرة سالم في السوق الكبير' && backup.project.format === 'vertical');

  // ---- Delete: cancel, then confirm ----
  await openMenuFor(page, 'مغامرة سالم في السوق الكبير');
  await page.click('dialog.dialog-sheet .sheet-item:has-text("حذف المشروع")');
  await page.waitForSelector('dialog[open] button[value="confirm"]');
  check('Delete dialog focuses "إلغاء" (the safe choice)', await page.evaluate(() => document.activeElement?.value === 'cancel'));
  await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/06-delete-confirm.png` });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  check('Escape cancels delete', (await page.$$('.project-card')).length === 3);

  await openMenuFor(page, 'مغامرة سالم في السوق الكبير');
  await page.click('dialog.dialog-sheet .sheet-item:has-text("حذف المشروع")');
  await page.click('dialog[open] button[value="confirm"]');
  await page.waitForFunction(() => document.querySelectorAll('.project-card').length === 2);
  check('Delete removes the project', (await exactCard(page, 'مغامرة سالم في السوق الكبير').count()) === 0);
  check('Deleting the open project closes it', !(await page.isVisible('.current-panel')) &&
    (await page.textContent('.project-chip')) === 'لا يوجد مشروع مفتوح');

  // ---- Import the backup ----
  const idsBefore = await storedIds(page);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('.header-actions button:has-text("استيراد")')]);
  await chooser.setFiles(backupPath);
  await page.waitForFunction(() => document.querySelectorAll('.project-card').length === 3);
  check('Import restores the deleted project', (await exactCard(page, 'مغامرة سالم في السوق الكبير').count()) === 1);
  const idsAfter = await storedIds(page);
  const newIds = idsAfter.filter((id) => !idsBefore.includes(id));
  check('Imported project gets a new id (never overwrites)', newIds.length === 1 && newIds[0] !== backup.project.id);

  // ---- Import a wrong file ----
  const badPath = `${OUT}/not-a-backup.json`;
  fs.writeFileSync(badPath, JSON.stringify({ hello: 'world' }));
  const [chooser2] = await Promise.all([page.waitForEvent('filechooser'), page.click('.header-actions button:has-text("استيراد")')]);
  await chooser2.setFiles(badPath);
  await page.waitForSelector('.toast-error');
  check('Wrong file shows a clear error', (await page.textContent('.toast-error')).includes('ليس نسخة احتياطية'));
  check('At most 3 messages on screen', (await page.$$('#toasts .toast')).length <= 3);
  check('Wrong file adds nothing', (await page.$$('.project-card')).length === 3);
  const brokenPath = `${OUT}/broken.json`;
  fs.writeFileSync(brokenPath, '{ not json');
  const [chooser3] = await Promise.all([page.waitForEvent('filechooser'), page.click('.header-actions button:has-text("استيراد")')]);
  await chooser3.setFiles(brokenPath);
  await page.waitForFunction(() => [...document.querySelectorAll('.toast-error')].some((t) => t.textContent.includes('تعذّرت قراءة')));
  check('Broken file shows a clear error', true);

  // ---- Every section page ----
  const sections = [
    ['/characters', 'استوديو الشخصيات', '٢'], ['/story', 'مولّد القصة', '٦'], ['/scenes', 'محرر المشاهد', '٤'],
    ['/timeline', 'الخط الزمني', '٤'], ['/audio', 'استوديو الصوت', '٥'], ['/subtitles', 'محرر الترجمة', '٥'],
    ['/preview', 'معاينة الفيديو', '٧'], ['/export', 'مركز التصدير', '٧'],
  ];
  for (const [route, title, stage] of sections) {
    await page.click(`.nav-link[href="#${route}"]`);
    await page.waitForFunction((t) => document.querySelector('.page-title')?.textContent === t, title);
    const ok = (await page.isVisible('.upcoming')) && (await page.textContent('.upcoming')).includes(`المرحلة ${stage} من ٨`) &&
      (await page.isVisible('.notice')) && (await page.getAttribute(`.nav-link[href="#${route}"]`, 'aria-current')) === 'page';
    check(`Section page: ${title}`, ok);
  }
  check('Tab title follows the page', (await page.title()) === 'مركز التصدير · استوديو ستيك مان');
  await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/07-section-no-project.png` });

  await page.click('.nav-link[href="#/"]');
  await page.waitForSelector('.project-card');
  await exactCard(page, 'مغامرة سالم في السوق الكبير').locator('button', { hasText: 'فتح' }).click();
  await page.waitForSelector('.current-panel');
  await page.click('.section-tile[href="#/characters"]');
  await page.waitForSelector('.project-line');
  check('Section shows the open project', (await page.textContent('.project-line strong')) === 'مغامرة سالم في السوق الكبير');
  await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/08-section-with-project.png` });

  await page.goto(`${BASE}#/no-such-page`);
  await page.waitForSelector('.page-title');
  check('Unknown address shows "not found"', (await page.textContent('.page-title')) === 'هذه الصفحة غير موجودة');

  await page.goto(BASE);
  await page.waitForSelector('.current-panel');
  check('Landscape: no sideways scrolling', await noHorizontalOverflow(page));
  const small = await smallTargets(page);
  check('Landscape: every button is at least 44px', small.length === 0, small.join(', '));
  check('Landscape: no errors in the console', errors.length === 0, errors.join(' | '));
  await context.close();

  // ================= iPad portrait (narrow layout with menu) =================
  for (const device of ['iPad Pro 11', 'iPad Mini']) {
    const ctx = await browser.newContext({ ...devices[device] });
    const p = await ctx.newPage();
    const errs = [];
    watchErrors(p, errs);
    await p.goto(BASE);
    await p.waitForSelector('.page-title');
    await p.evaluate(() => document.fonts.ready);
    const label = `${device} portrait`;
    check(`${label}: menu button visible`, await p.isVisible('#menuBtn'));
    check(`${label}: menu closed and not reachable`, await p.evaluate(() => document.getElementById('sidebar').inert === true &&
      getComputedStyle(document.getElementById('sidebar')).visibility === 'hidden'));
    if (device === 'iPad Pro 11') {
      await p.click('.header-actions a[href="#/new"]');
      await p.fill('#new-project-name', 'قصة الجمل الذكي');
      await p.click('form button[type="submit"]');
      await p.waitForSelector('.current-panel');
      check(`${label}: project picture sits beside its details`, await p.evaluate(() => {
        const thumb = document.querySelector('.current-thumb').getBoundingClientRect();
        const info = document.querySelector('.current-info').getBoundingClientRect();
        return Math.abs(thumb.top - info.top) < info.height && thumb.left > info.left;
      }));
      await p.waitForTimeout(500);
      await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/09-portrait-dashboard.png`, fullPage: true });
    }
    await p.tap('#menuBtn');
    await p.waitForTimeout(350);
    check(`${label}: menu opens`, await p.evaluate(() => document.getElementById('sidebar').inert === false &&
      getComputedStyle(document.getElementById('sidebar')).visibility === 'visible') &&
      (await p.getAttribute('#menuBtn', 'aria-expanded')) === 'true');
    if (device === 'iPad Pro 11') { await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/10-portrait-menu.png` }) }
    await p.tap('.nav-link[href="#/audio"]');
    await p.waitForFunction(() => document.querySelector('.page-title')?.textContent === 'استوديو الصوت');
    await p.waitForTimeout(350);
    check(`${label}: tapping a link navigates and closes the menu`, await p.evaluate(() => !document.getElementById('app').classList.contains('menu-open')));
    await p.tap('#menuBtn');
    await p.waitForTimeout(300);
    await p.tap('#scrim', { position: { x: 40, y: 400 } });
    await p.waitForTimeout(300);
    check(`${label}: tapping outside closes the menu`, await p.evaluate(() => !document.getElementById('app').classList.contains('menu-open')));
    if (device === 'iPad Pro 11') { await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/11-portrait-section.png` }) }
    await p.goto(BASE);
    await p.waitForSelector('.page-title');
    check(`${label}: no sideways scrolling`, await noHorizontalOverflow(p));
    const s = await smallTargets(p);
    check(`${label}: every button is at least 44px`, s.length === 0, s.join(', '));
    check(`${label}: no errors in the console`, errs.length === 0, errs.join(' | '));
    await ctx.close();
  }

  // ================= Split View (very narrow) =================
  {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 1000 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    await p.goto(`${BASE}#/new`);
    await p.waitForSelector('#new-project-name');
    check('Split View 375px: no sideways scrolling on new project', await noHorizontalOverflow(p));
    await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/12-splitview-new.png`, fullPage: true });
    await ctx.close();
  }

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((err) => {
  console.error(err);
  process.exit(2);
});
