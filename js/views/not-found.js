import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';

export function renderNotFound(container) {
  container.append(
    h(
      'div',
      { class: 'page page-narrow' },
      h(
        'div',
        { class: 'empty' },
        h('h1', { class: 'page-title' }, 'هذه الصفحة غير موجودة'),
        h('p', { class: 'empty-text' }, 'ربما تغيّر الرابط. ارجع إلى لوحة التحكم وتابع من هناك.'),
        h('a', { class: 'btn btn-primary', href: '#/' }, icon('home'), 'العودة إلى لوحة التحكم'),
      ),
    ),
  );
}
