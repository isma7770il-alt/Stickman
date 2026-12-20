// Reusable interface pieces: video format picker, project thumbnail, form fields.

import { FORMATS, getFormat } from '../storage/projects.js';
import { h } from './dom.js';
import { formatInt } from './format.js';
import { icon, stickmanFigure } from './icons.js';

const FORMAT_TEXT = {
  vertical: { name: 'عمودي', hint: 'يوتيوب شورتس، تيك توك، ريلز' },
  horizontal: { name: 'أفقي', hint: 'يوتيوب والفيديوهات الطويلة' },
};

export function formatTitle(format) {
  const [a, b] = format.ratio;
  return `${FORMAT_TEXT[format.id].name} ${formatInt(a)}:${formatInt(b)}`;
}

export function formatSize(format) {
  return `${formatInt(format.width)}×${formatInt(format.height)}`;
}

export function formatPicker({ name = 'format', selected = FORMATS.vertical.id } = {}) {
  return h(
    'div',
    { class: 'format-picker' },
    Object.values(FORMATS).map((format) =>
      h(
        'label',
        { class: 'format-option' },
        h('input', { type: 'radio', name, value: format.id, checked: format.id === selected }),
        h(
          'span',
          { class: 'format-card' },
          h('span', { class: 'format-check' }, icon('check', 18)),
          h('span', { class: 'format-stage' }, frame(format.id)),
          h('span', { class: 'format-title' }, formatTitle(format)),
          h('span', { class: 'format-hint' }, FORMAT_TEXT[format.id].hint),
          h('span', { class: 'format-size' }, formatSize(format)),
        ),
      ),
    ),
  );
}

export function readFormat(form, name = 'format') {
  return form.querySelector(`input[name="${name}"]:checked`)?.value ?? '';
}

function frame(formatId, size = 'md') {
  const figureHeight = { sm: 34, md: 40, lg: 56 }[size];
  return h('span', { class: `thumb-frame ${formatId} size-${size}` }, stickmanFigure(figureHeight));
}

export function projectThumb(project, size = 'md') {
  return frame(getFormat(project).id, size);
}

// A labelled form field with a hint line and an error line that screen readers announce.
export function field({ id, label, control, hint }) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  control.id = id;
  control.setAttribute('aria-describedby', hint ? `${hintId} ${errorId}` : errorId);
  const error = h('p', { class: 'field-error', id: errorId, hidden: true });
  const wrapper = h(
    'div',
    { class: 'field' },
    h('label', { class: 'field-label', for: id }, label),
    control,
    hint && h('p', { class: 'field-hint', id: hintId }, hint),
    error,
  );
  const setError = (message) => {
    wrapper.classList.toggle('is-invalid', Boolean(message));
    control.setAttribute('aria-invalid', message ? 'true' : 'false');
    error.textContent = message ?? '';
    error.hidden = !message;
  };
  // The error disappears as soon as the user starts fixing the field.
  control.addEventListener('input', () => {
    if (wrapper.classList.contains('is-invalid')) setError(null);
  });
  return { element: wrapper, control, setError };
}

// The same idea for a group of radio buttons (no single control to label).
export function fieldset({ legend, content, hint }) {
  const error = h('p', { class: 'field-error', role: 'alert', hidden: true });
  const wrapper = h(
    'fieldset',
    { class: 'field' },
    h('legend', { class: 'field-label' }, legend),
    hint && h('p', { class: 'field-hint' }, hint),
    content,
    error,
  );
  const setError = (message) => {
    wrapper.classList.toggle('is-invalid', Boolean(message));
    error.textContent = message ?? '';
    error.hidden = !message;
  };
  wrapper.addEventListener('change', () => setError(null));
  return { element: wrapper, setError };
}

// Project name + format + description, shared by "new project" and "edit project".
export function projectFormFields({ idPrefix, values = {} }) {
  const name = field({
    id: `${idPrefix}-name`,
    label: 'اسم المشروع',
    hint: 'مثال: مغامرة سالم في السوق',
    control: h('input', {
      class: 'input',
      type: 'text',
      name: 'name',
      value: values.name ?? '',
      autocomplete: 'off',
      enterkeyhint: 'done',
    }),
  });
  const format = fieldset({
    legend: 'مقاس الفيديو',
    hint: 'يمكنك تغييره لاحقًا من «تعديل المشروع».',
    content: formatPicker({ selected: values.format }),
  });
  const descriptionControl = h('textarea', { class: 'input textarea', name: 'description', rows: 3 });
  descriptionControl.value = values.description ?? '';
  const description = field({
    id: `${idPrefix}-description`,
    label: 'وصف قصير (اختياري)',
    hint: 'فكرة الفيديو باختصار، حتى تتذكرها لاحقًا.',
    control: descriptionControl,
  });

  return {
    elements: [name.element, format.element, description.element],
    read(form) {
      return { name: name.control.value, format: readFormat(form), description: description.control.value };
    },
    // Shows the errors from validateProjectInput(); returns true when there are none.
    showErrors(errors) {
      name.setError(errors.name);
      format.setError(errors.format);
      description.setError(errors.description);
      if (errors.name) name.control.focus();
      else if (errors.description) description.control.focus();
      return Object.keys(errors).length === 0;
    },
  };
}
