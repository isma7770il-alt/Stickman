// Entry point: checks browser support, opens storage, restores the open project, and renders pages.

import { APP_NAME } from './config.js';
import { getPath, navigate, onRouteChange } from './router.js';
import { findSection } from './sections.js';
import { getCurrentProject, getStoredProjectId, onProjectChange, setCurrentProject } from './state.js';
import { openDB } from './storage/db.js';
import { getProject } from './storage/projects.js';
import { h } from './ui/dom.js';
import { renderNav, renderProjectChip } from './ui/nav.js';
import { showError } from './ui/toast.js';
import { renderDashboard } from './views/dashboard.js';
import { renderNewProject } from './views/new-project.js';
import { renderNotFound } from './views/not-found.js';
import { renderSection } from './views/section.js';

const app = document.getElementById('app');
const view = document.getElementById('view');
const sidebar = document.getElementById('sidebar');
const menuButton = document.getElementById('menuBtn');
const scrim = document.getElementById('scrim');
const projectChip = document.getElementById('projectChip');
const narrowScreen = window.matchMedia('(max-width: 899px)');

boot();

async function boot() {
  const missing = findMissingFeature();
  if (missing) {
    showFatal('متصفحك لا يدعم الاستوديو', `ينقص المتصفح: ${missing}. حدّث نظام الآيباد إلى آخر إصدار، ثم افتح الصفحة في Safari.`);
    return;
  }
  try {
    await openDB();
  } catch (err) {
    console.error(err);
    showFatal(
      'تعذّر فتح مساحة التخزين',
      'لا يستطيع الاستوديو حفظ المشاريع في هذا المتصفح. إذا كنت في التصفح الخاص فافتحه في نافذة عادية، وتأكد أن Safari محدّث.',
    );
    return;
  }

  await restoreOpenProject();
  setupMenu();
  window.addEventListener('unhandledrejection', (event) => showError(event.reason));
  onProjectChange(() => renderChrome());
  onRouteChange(render);
  render();
}

function findMissingFeature() {
  if (!('indexedDB' in window)) return 'حفظ المشاريع (IndexedDB)';
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return 'النوافذ الحوارية';
  if (typeof Intl.RelativeTimeFormat !== 'function') return 'تنسيق التواريخ';
  return null;
}

async function restoreOpenProject() {
  const id = getStoredProjectId();
  if (!id) return;
  try {
    setCurrentProject(await getProject(id));
  } catch (err) {
    console.error(err);
    setCurrentProject(null);
  }
}

function render() {
  const path = getPath();
  const section = findSection(path);
  closeMenu();
  renderChrome(path);
  view.replaceChildren();

  const context = { project: getCurrentProject(), navigate };
  try {
    if (!section) renderNotFound(view, context);
    else if (section.id === 'dashboard') renderDashboard(view, context);
    else if (section.id === 'new') renderNewProject(view, context);
    else renderSection(view, section, context);
  } catch (err) {
    showError(err);
  }

  document.title = section && section.id !== 'dashboard' ? `${section.title} · ${APP_NAME}` : APP_NAME;
  window.scrollTo(0, 0);
  view.focus({ preventScroll: true });
}

function renderChrome(path = getPath()) {
  renderNav(sidebar, { path });
  renderProjectChip(projectChip, getCurrentProject());
}

function showFatal(title, message) {
  view.replaceChildren(h('div', { class: 'card fatal', role: 'alert' }, h('h1', {}, title), h('p', {}, message)));
}

// ---- Side menu on narrow screens (iPad in portrait) ----

function setupMenu() {
  menuButton.addEventListener('click', () => (app.classList.contains('menu-open') ? closeMenu() : openMenu()));
  scrim.addEventListener('click', closeMenu);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && app.classList.contains('menu-open')) {
      closeMenu();
      menuButton.focus();
    }
  });
  narrowScreen.addEventListener('change', () => {
    if (!narrowScreen.matches) closeMenu();
    syncMenu();
  });
  syncMenu();
}

function openMenu() {
  app.classList.add('menu-open');
  scrim.hidden = false;
  syncMenu();
  sidebar.querySelector('a')?.focus();
}

function closeMenu() {
  app.classList.remove('menu-open');
  scrim.hidden = true;
  syncMenu();
}

function syncMenu() {
  const open = app.classList.contains('menu-open');
  menuButton.setAttribute('aria-expanded', String(open));
  // A hidden drawer must not be reachable with the keyboard or VoiceOver.
  sidebar.inert = narrowScreen.matches && !open;
}
