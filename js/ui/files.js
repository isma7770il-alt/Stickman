// Saving files to the device and picking files from it.

import { h } from './dom.js';

// On iPad, Safari asks to confirm, then saves the file in the Downloads folder of the Files app.
export function downloadText(text, fileName, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = h('a', { href: url, download: fileName, hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
  // Revoke late: Safari may still be reading the file after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// Must be called directly from a tap, otherwise Safari blocks the file picker.
// Resolves with the chosen File, or null when the user cancels.
export function pickFile({ accept }) {
  return new Promise((resolve) => {
    const input = h('input', { type: 'file', accept, class: 'visually-hidden', tabindex: '-1', 'aria-hidden': 'true' });
    const finish = (file) => {
      input.remove();
      resolve(file);
    };
    input.addEventListener('change', () => finish(input.files?.[0] ?? null), { once: true });
    input.addEventListener('cancel', () => finish(null), { once: true });
    document.body.append(input);
    input.click();
  });
}
