// Modal dialogs built on the native <dialog> element (touch friendly, closes with Esc or a tap outside).

import { h, uniqueId } from './dom.js';
import { icon } from './icons.js';
import { showError } from './toast.js';

function createShell(title, className = '') {
  const titleId = uniqueId('dialog-title');
  const dialog = h('dialog', { class: `dialog ${className}`.trim(), 'aria-labelledby': titleId });
  const header = h(
    'div',
    { class: 'dialog-header' },
    h('h2', { id: titleId, class: 'dialog-title' }, title),
    h(
      'button',
      { class: 'icon-btn', type: 'button', 'aria-label': 'إغلاق', onClick: () => dialog.close('cancel') },
      icon('close'),
    ),
  );
  // A tap on the dimmed backdrop lands on the <dialog> itself.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close('cancel');
  });
  return { dialog, header };
}

function show(dialog) {
  return new Promise((resolve) => {
    dialog.addEventListener(
      'close',
      () => {
        resolve(dialog.returnValue || 'cancel');
        dialog.remove();
      },
      { once: true },
    );
    document.body.append(dialog);
    dialog.showModal();
  });
}

// buttons: [{ value, label, variant, icon, autofocus }]. The value "cancel" always just closes.
// onSubmit(value, form) may return false to keep the dialog open (for example, invalid input).
export function openDialog({ title, content, buttons, onSubmit, className }) {
  const { dialog, header } = createShell(title, className);
  const actionButtons = buttons.map((b) =>
    h(
      'button',
      { class: `btn ${b.variant ?? ''}`.trim(), type: 'submit', value: b.value, autofocus: b.autofocus },
      b.icon && icon(b.icon),
      b.label,
    ),
  );
  const form = h(
    'form',
    { method: 'dialog', class: 'dialog-form', novalidate: true },
    header,
    h('div', { class: 'dialog-body' }, content),
    h('div', { class: 'dialog-actions' }, actionButtons),
  );

  form.addEventListener('submit', async (event) => {
    const value = event.submitter?.value ?? buttons[0]?.value;
    if (value === 'cancel' || !onSubmit) return;
    event.preventDefault();
    actionButtons.forEach((button) => (button.disabled = true));
    try {
      const result = await onSubmit(value, form);
      if (result !== false) dialog.close(value);
    } catch (err) {
      showError(err);
    } finally {
      actionButtons.forEach((button) => (button.disabled = false));
    }
  });

  dialog.append(form);
  return show(dialog);
}

export async function confirmDialog({ title, message, confirmText = 'تأكيد', danger = false }) {
  const result = await openDialog({
    title,
    content: h('p', { class: 'dialog-message' }, message),
    buttons: [
      {
        value: 'confirm',
        label: confirmText,
        variant: danger ? 'btn-danger-solid' : 'btn-primary',
        icon: danger ? 'trash' : undefined,
      },
      // For dangerous actions the safe choice gets the focus.
      { value: 'cancel', label: 'إلغاء', autofocus: danger },
    ],
  });
  return result === 'confirm';
}

// A list of actions. Each action runs inside the tap itself, so downloads and file pickers are allowed.
// actions: [{ id, label, icon, danger, run }]
export function actionSheet({ title, actions }) {
  const { dialog, header } = createShell(title, 'dialog-sheet');
  const list = h(
    'ul',
    { class: 'sheet-list', role: 'list' },
    actions.map((action) =>
      h(
        'li',
        {},
        h(
          'button',
          {
            class: `sheet-item${action.danger ? ' is-danger' : ''}`,
            type: 'button',
            onClick: () => {
              dialog.close(action.id);
              action.run();
            },
          },
          icon(action.icon),
          h('span', {}, action.label),
        ),
      ),
    ),
  );
  dialog.append(
    h(
      'div',
      { class: 'dialog-form' },
      header,
      h('div', { class: 'dialog-body' }, list),
      h(
        'div',
        { class: 'dialog-actions' },
        h('button', { class: 'btn', type: 'button', onClick: () => dialog.close('cancel') }, 'إلغاء'),
      ),
    ),
  );
  return show(dialog);
}
