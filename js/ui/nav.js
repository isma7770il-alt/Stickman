// Side navigation and the open-project chip in the top bar.

import { APP_VERSION, COMPLETED_STAGE, STAGES } from '../config.js';
import { SECTIONS } from '../sections.js';
import { h } from './dom.js';
import { formatInt } from './format.js';
import { icon } from './icons.js';

const GROUPS = [
  { title: 'البداية', filter: (section) => !section.needsProject },
  { title: 'الإنتاج', filter: (section) => section.needsProject },
];

export function renderNav(nav, { path }) {
  nav.replaceChildren(
    ...GROUPS.map((group) =>
      h(
        'div',
        { class: 'nav-group' },
        h('p', { class: 'nav-group-title' }, group.title),
        h(
          'ul',
          { class: 'nav-list', role: 'list' },
          SECTIONS.filter(group.filter).map((section) => h('li', {}, navLink(section, path))),
        ),
      ),
    ),
    h(
      'p',
      { class: 'nav-footer' },
      'الإصدار ',
      h('span', { dir: 'ltr' }, APP_VERSION),
      ` · اكتملت المرحلة ${formatInt(COMPLETED_STAGE)} من ${formatInt(STAGES.length)}`,
    ),
  );
}

function navLink(section, path) {
  const soon = section.stage > COMPLETED_STAGE;
  return h(
    'a',
    { class: 'nav-link', href: `#${section.route}`, 'aria-current': section.route === path ? 'page' : null },
    icon(section.icon),
    h('span', { class: 'nav-label' }, section.title),
    soon && h('span', { class: 'badge-soon' }, 'قريبًا'),
  );
}

export function renderProjectChip(container, project) {
  container.replaceChildren(
    project
      ? h(
          'a',
          { class: 'project-chip', href: '#/', title: project.name },
          icon('folder', 20),
          h('span', { class: 'visually-hidden' }, 'المشروع المفتوح: '),
          h('span', { class: 'chip-text' }, project.name),
        )
      : h('a', { class: 'project-chip is-empty', href: '#/' }, 'لا يوجد مشروع مفتوح'),
  );
}
