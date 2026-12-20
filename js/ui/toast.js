// Short messages at the bottom of the screen.

import { UserError, errorMessage } from '../errors.js';
import { h } from './dom.js';

const MAX_VISIBLE = 3;

export function toast(message, { type = 'info', duration = 3500 } = {}) {
  const host = document.getElementById('toasts');
  if (!host) return;
  const el = h('div', { class: `toast toast-${type}`, role: type === 'error' ? 'alert' : 'status' }, message);
  host.append(el);
  // Keep at most 3 messages on screen so they never cover the page.
  while (host.children.length > MAX_VISIBLE) host.firstElementChild.remove();
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 400);
  }, duration);
}

export function showError(err) {
  // Expected problems (like a wrong backup file) are explained to the user; only real bugs are logged.
  if (!(err instanceof UserError)) console.error(err);
  toast(errorMessage(err), { type: 'error', duration: 6000 });
}
