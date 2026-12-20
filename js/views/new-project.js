// "New project" page: name, video format and optional description.

import { setCurrentProject } from '../state.js';
import { createProject, saveNewProject, validateProjectInput } from '../storage/projects.js';
import { projectFormFields } from '../ui/components.js';
import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { showError, toast } from '../ui/toast.js';

export function renderNewProject(container, { navigate }) {
  const fields = projectFormFields({ idPrefix: 'new-project', values: { format: 'vertical' } });
  const submit = h('button', { class: 'btn btn-primary btn-large', type: 'submit' }, icon('check'), 'إنشاء المشروع');

  const form = h(
    'form',
    { class: 'form card', novalidate: true },
    fields.elements,
    h('div', { class: 'button-row' }, submit, h('a', { class: 'btn btn-ghost btn-large', href: '#/' }, 'إلغاء')),
  );

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = fields.read(form);
    if (!fields.showErrors(validateProjectInput(input))) return;
    submit.disabled = true;
    try {
      const project = await saveNewProject(createProject(input));
      setCurrentProject(project);
      toast(`تم إنشاء مشروع «${project.name}» وحفظه.`, { type: 'success' });
      navigate('/');
    } catch (err) {
      submit.disabled = false;
      showError(err);
    }
  });

  container.append(
    h(
      'div',
      { class: 'page page-narrow' },
      h(
        'header',
        { class: 'page-header' },
        h(
          'div',
          {},
          h('h1', { class: 'page-title' }, 'مشروع جديد'),
          h('p', { class: 'lead' }, 'اختر اسمًا ومقاسًا لمشروعك. يمكنك تعديلهما لاحقًا.'),
        ),
      ),
      form,
    ),
  );
}
