// Dashboard: the open project, all saved projects, backups and import.

import { COMPLETED_STAGE } from '../config.js';
import { SECTIONS } from '../sections.js';
import { getCurrentProject, setCurrentProject } from '../state.js';
import { getStorageStatus, isStandalone } from '../storage/persistence.js';
import {
  backupFileName,
  createBackup,
  deleteProject,
  duplicateProject,
  getFormat,
  importBackup,
  listProjects,
  updateProject,
  validateProjectInput,
} from '../storage/projects.js';
import { formatSize, formatTitle, projectFormFields, projectThumb } from '../ui/components.js';
import { actionSheet, confirmDialog, openDialog } from '../ui/dialog.js';
import { h } from '../ui/dom.js';
import { downloadText, pickFile } from '../ui/files.js';
import { formatBytes, formatDateTime, formatInt, formatRelative } from '../ui/format.js';
import { emptyIllustration, icon } from '../ui/icons.js';
import { showError, toast } from '../ui/toast.js';

const TIP_DISMISSED_KEY = 'stickman.tip.protectProjects.dismissed';
const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

export function renderDashboard(container) {
  const tipSlot = h('div');
  const currentSlot = h('div');
  const listSlot = h('section', { class: 'block', 'aria-labelledby': 'projects-title' });
  const storageSlot = h('p', { class: 'storage-line' });

  container.append(
    h(
      'div',
      { class: 'page' },
      h(
        'header',
        { class: 'page-header' },
        h(
          'div',
          {},
          h('h1', { class: 'page-title' }, 'لوحة التحكم'),
          h('p', { class: 'lead' }, 'أنشئ مشروعًا جديدًا، أو تابع العمل على مشاريعك المحفوظة.'),
        ),
        h(
          'div',
          { class: 'header-actions' },
          h('a', { class: 'btn btn-primary', href: '#/new' }, icon('plus'), 'مشروع جديد'),
          h('button', { class: 'btn', type: 'button', onClick: importProject }, icon('upload'), 'استيراد نسخة احتياطية'),
        ),
      ),
      tipSlot,
      currentSlot,
      listSlot,
      storageSlot,
    ),
  );

  renderTip();
  refresh().catch(showError);

  async function refresh() {
    const projects = await listProjects();
    syncCurrentProject(projects);
    renderCurrent(getCurrentProject());
    renderList(projects);
    renderStorage();
  }

  // Keeps the open project up to date if it changed or was deleted elsewhere.
  function syncCurrentProject(projects) {
    const current = getCurrentProject();
    if (!current) return;
    const fresh = projects.find((p) => p.id === current.id);
    if (!fresh) setCurrentProject(null);
    else if (fresh.updatedAt !== current.updatedAt) setCurrentProject(fresh);
  }

  // ---- Protect-your-projects tip ----

  function renderTip() {
    if (isStandalone() || readFlag(TIP_DISMISSED_KEY)) {
      tipSlot.replaceChildren();
      return;
    }
    tipSlot.replaceChildren(
      h(
        'aside',
        { class: 'tip', 'aria-label': 'نصيحة' },
        h('span', { class: 'tip-icon' }, icon('shield', 28)),
        h(
          'div',
          { class: 'tip-text' },
          h('strong', {}, 'احمِ مشاريعك من الضياع'),
          h(
            'p',
            {},
            'قد يحذف Safari بيانات المواقع التي لا تُفتح لفترة طويلة. اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»، وافتح الاستوديو من هناك دائمًا. ونزّل نسخة احتياطية من مشاريعك المهمة بين فترة وأخرى.',
          ),
        ),
        h(
          'button',
          {
            class: 'btn btn-small',
            type: 'button',
            onClick: () => {
              writeFlag(TIP_DISMISSED_KEY);
              renderTip();
            },
          },
          'فهمت',
        ),
      ),
    );
  }

  // ---- Open project ----

  function renderCurrent(project) {
    if (!project) {
      currentSlot.replaceChildren();
      return;
    }
    const format = getFormat(project);
    currentSlot.replaceChildren(
      h(
        'section',
        { class: 'card current-panel', 'aria-labelledby': 'current-title' },
        h('div', { class: 'current-thumb' }, projectThumb(project, 'lg')),
        h(
          'div',
          { class: 'current-info' },
          h('p', { class: 'eyebrow' }, 'المشروع المفتوح'),
          h('h2', { id: 'current-title', class: 'current-name' }, project.name),
          project.description && h('p', { class: 'current-desc' }, project.description),
          h(
            'dl',
            { class: 'facts' },
            fact('المقاس', formatTitle(format)),
            fact('الدقة', formatSize(format)),
            fact('معدل الإطارات', `${formatInt(project.fps)} إطارًا في الثانية`),
            fact('تاريخ الإنشاء', formatDateTime(project.createdAt)),
            fact('آخر تعديل', formatRelative(project.updatedAt)),
          ),
          h(
            'div',
            { class: 'button-row' },
            h('button', { class: 'btn', type: 'button', onClick: () => editProject(project) }, icon('edit'), 'تعديل'),
            h(
              'button',
              { class: 'btn', type: 'button', onClick: () => downloadBackup(project) },
              icon('download'),
              'نسخة احتياطية',
            ),
            h('button', { class: 'btn btn-ghost', type: 'button', onClick: closeProject }, icon('close'), 'إغلاق المشروع'),
          ),
        ),
      ),
      h(
        'section',
        { class: 'block', 'aria-labelledby': 'sections-title' },
        h('h2', { id: 'sections-title', class: 'block-title' }, 'أقسام المشروع'),
        h(
          'div',
          { class: 'section-grid' },
          SECTIONS.filter((s) => s.needsProject).map((section) =>
            h(
              'a',
              { class: 'section-tile', href: `#${section.route}` },
              h('span', { class: 'tile-icon' }, icon(section.icon, 26)),
              h('span', { class: 'tile-title' }, section.title),
              section.stage > COMPLETED_STAGE
                ? h('span', { class: 'badge-soon' }, `قريبًا · المرحلة ${formatInt(section.stage)}`)
                : null,
            ),
          ),
        ),
      ),
    );
  }

  function fact(label, value) {
    return h('div', { class: 'fact' }, h('dt', {}, label), h('dd', {}, value));
  }

  // ---- All projects ----

  function renderList(projects) {
    const head = h(
      'div',
      { class: 'block-head' },
      h('h2', { id: 'projects-title', class: 'block-title' }, 'مشاريعك'),
      projects.length > 0 && h('span', { class: 'count-pill' }, formatInt(projects.length)),
    );
    if (projects.length === 0) {
      listSlot.replaceChildren(
        head,
        h(
          'div',
          { class: 'empty' },
          emptyIllustration(),
          h('h3', { class: 'empty-title' }, 'لا توجد مشاريع بعد'),
          h('p', { class: 'empty-text' }, 'ابدأ مشروعك الأول، واختر مقاس الفيديو المناسب لمنصتك.'),
          h('a', { class: 'btn btn-primary', href: '#/new' }, icon('plus'), 'إنشاء أول مشروع'),
        ),
      );
      return;
    }
    listSlot.replaceChildren(head, h('div', { class: 'project-grid' }, projects.map(projectCard)));
  }

  function projectCard(project) {
    const isOpen = getCurrentProject()?.id === project.id;
    return h(
      'article',
      { class: `card project-card${isOpen ? ' is-open' : ''}`, 'aria-label': project.name },
      h(
        'div',
        { class: 'project-thumb' },
        projectThumb(project),
        isOpen && h('span', { class: 'badge-open' }, 'مفتوح'),
      ),
      h(
        'div',
        { class: 'project-body' },
        h('h3', { class: 'project-name' }, project.name),
        project.description && h('p', { class: 'project-desc' }, project.description),
        h(
          'p',
          { class: 'project-meta' },
          h('span', {}, formatTitle(getFormat(project))),
          h('span', {}, `آخر تعديل ${formatRelative(project.updatedAt)}`),
        ),
        h(
          'div',
          { class: 'project-actions' },
          isOpen
            ? h('span', { class: 'open-note' }, icon('check', 20), 'مفتوح الآن')
            : h('button', { class: 'btn btn-primary', type: 'button', onClick: () => openProject(project) }, 'فتح'),
          h(
            'button',
            {
              class: 'icon-btn icon-btn-bordered',
              type: 'button',
              'aria-label': `خيارات المشروع ${project.name}`,
              onClick: () => projectMenu(project),
            },
            icon('more'),
          ),
        ),
      ),
    );
  }

  function projectMenu(project) {
    actionSheet({
      title: project.name,
      actions: [
        { id: 'edit', label: 'تعديل البيانات', icon: 'edit', run: () => editProject(project) },
        { id: 'duplicate', label: 'إنشاء نسخة مكررة', icon: 'copy', run: () => copyProject(project) },
        { id: 'backup', label: 'تنزيل نسخة احتياطية', icon: 'download', run: () => downloadBackup(project) },
        { id: 'delete', label: 'حذف المشروع', icon: 'trash', danger: true, run: () => removeProject(project) },
      ],
    });
  }

  // ---- Actions ----

  function openProject(project) {
    setCurrentProject(project);
    toast(`تم فتح «${project.name}»`, { type: 'success' });
    refresh().catch(showError);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeProject() {
    setCurrentProject(null);
    toast('تم إغلاق المشروع.');
    refresh().catch(showError);
  }

  async function editProject(project) {
    const fields = projectFormFields({ idPrefix: 'edit-project', values: project });
    await openDialog({
      title: 'تعديل المشروع',
      content: fields.elements,
      buttons: [
        { value: 'save', label: 'حفظ التعديلات', variant: 'btn-primary', icon: 'check' },
        { value: 'cancel', label: 'إلغاء' },
      ],
      onSubmit: async (_value, form) => {
        const input = fields.read(form);
        if (!fields.showErrors(validateProjectInput(input))) return false;
        const updated = await updateProject(project.id, input);
        if (getCurrentProject()?.id === updated.id) setCurrentProject(updated);
        toast('تم حفظ التعديلات.', { type: 'success' });
        await refresh();
        return true;
      },
    });
  }

  async function copyProject(project) {
    try {
      const copy = await duplicateProject(project.id);
      toast(`تم إنشاء نسخة مكررة باسم «${copy.name}»`, { type: 'success' });
      await refresh();
    } catch (err) {
      showError(err);
    }
  }

  function downloadBackup(project) {
    downloadText(createBackup(project), backupFileName(project));
    toast('بدأ تنزيل النسخة الاحتياطية. تجدها في مجلد التنزيلات.', { type: 'success' });
  }

  async function removeProject(project) {
    const confirmed = await confirmDialog({
      title: 'حذف المشروع؟',
      message: `سيُحذف مشروع «${project.name}» نهائيًا من هذا الجهاز، ولا يمكن التراجع. إذا كان مهمًا، نزّل نسخة احتياطية منه أولًا.`,
      confirmText: 'حذف نهائيًا',
      danger: true,
    });
    if (!confirmed) return;
    try {
      await deleteProject(project.id);
      if (getCurrentProject()?.id === project.id) setCurrentProject(null);
      toast(`تم حذف «${project.name}»`);
      await refresh();
    } catch (err) {
      showError(err);
    }
  }

  async function importProject() {
    const file = await pickFile({ accept: '.json,application/json' });
    if (!file) return;
    try {
      if (file.size > MAX_BACKUP_BYTES) {
        toast('الملف كبير جدًا، ولا يبدو نسخة احتياطية من الاستوديو.', { type: 'error' });
        return;
      }
      const project = await importBackup(await file.text());
      toast(`تم استيراد «${project.name}» كمشروع جديد.`, { type: 'success' });
      await refresh();
    } catch (err) {
      showError(err);
    }
  }

  // ---- Storage line ----

  async function renderStorage() {
    const status = await getStorageStatus();
    const parts = [];
    if (status.usage !== null) parts.push(`المساحة المستخدمة على هذا الجهاز: ${formatBytes(status.usage)}`);
    if (status.persisted) parts.push('الحفظ الدائم مفعّل');
    storageSlot.textContent = parts.join(' · ');
  }
}

function readFlag(key) {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeFlag(key) {
  try {
    localStorage.setItem(key, '1');
  } catch {
    // Ignore: the tip will simply show again next time.
  }
}
