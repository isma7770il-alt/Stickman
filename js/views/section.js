// Page for a studio section that a later development stage will build.
// It says so clearly and lists what is planned, instead of showing fake controls.

import { COMPLETED_STAGE, STAGES } from '../config.js';
import { h } from '../ui/dom.js';
import { formatInt } from '../ui/format.js';
import { icon } from '../ui/icons.js';

export function renderSection(container, section, { project }) {
  container.append(
    h(
      'div',
      { class: 'page page-narrow' },
      h(
        'header',
        { class: 'section-hero' },
        h('span', { class: 'section-icon' }, icon(section.icon, 34)),
        h('div', {}, h('h1', { class: 'page-title' }, section.title), h('p', { class: 'lead' }, section.summary)),
      ),
      section.needsProject && projectNotice(project),
      section.stage > COMPLETED_STAGE ? upcomingPanel(section) : null,
    ),
  );
}

function projectNotice(project) {
  if (project) {
    return h(
      'p',
      { class: 'project-line' },
      icon('folder', 20),
      'المشروع المفتوح: ',
      h('strong', {}, project.name),
    );
  }
  return h(
    'div',
    { class: 'notice' },
    h(
      'div',
      {},
      h('strong', {}, 'لا يوجد مشروع مفتوح'),
      h('p', {}, 'هذا القسم يعمل على مشروع محدد. افتح مشروعًا من لوحة التحكم، أو أنشئ مشروعًا جديدًا.'),
    ),
    h(
      'div',
      { class: 'button-row' },
      h('a', { class: 'btn btn-small', href: '#/' }, icon('folder', 20), 'فتح مشروع'),
      h('a', { class: 'btn btn-small', href: '#/new' }, icon('plus', 20), 'مشروع جديد'),
    ),
  );
}

function upcomingPanel(section) {
  const stageName = STAGES[section.stage - 1];
  return h(
    'section',
    { class: 'card upcoming', 'aria-labelledby': 'upcoming-title' },
    h(
      'div',
      { class: 'upcoming-head' },
      h('span', { class: 'upcoming-icon' }, icon('construction', 28)),
      h('h2', { id: 'upcoming-title', class: 'upcoming-title' }, 'هذا القسم قيد البناء'),
    ),
    h(
      'p',
      {},
      'سيُبنى في المرحلة ',
      h('strong', {}, `${formatInt(section.stage)} من ${formatInt(STAGES.length)}`),
      `: ${stageName}. الميزات المخطط لها:`,
    ),
    h('ul', { class: 'feature-list' }, section.features.map((feature) => h('li', {}, feature))),
    stageTrack(section.stage),
  );
}

function stageTrack(targetStage) {
  return h(
    'div',
    { class: 'stage-track-wrap' },
    h(
      'ol',
      { class: 'stage-track', 'aria-label': 'مراحل بناء الاستوديو' },
      STAGES.map((name, index) => {
        const number = index + 1;
        const state = number <= COMPLETED_STAGE ? 'done' : number === targetStage ? 'target' : 'todo';
        const status = { done: 'مكتملة', target: 'مرحلة هذا القسم', todo: 'لم تبدأ' }[state];
        return h('li', { class: `stage-step is-${state}`, title: name }, h('span', { class: 'visually-hidden' }, `المرحلة ${formatInt(number)}، ${name}: ${status}`));
      }),
    ),
    h(
      'p',
      { class: 'stage-legend', 'aria-hidden': 'true' },
      h('span', { class: 'legend-item' }, h('span', { class: 'legend-swatch is-done' }), 'مراحل مكتملة'),
      h('span', { class: 'legend-item' }, h('span', { class: 'legend-swatch is-target' }), 'مرحلة هذا القسم'),
    ),
  );
}
