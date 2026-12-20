// Arabic formatting for numbers, dates and sizes.

import { LOCALE } from '../config.js';

const integer = new Intl.NumberFormat(LOCALE, { useGrouping: false, maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const relative = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });
const dateTime = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });
const dateOnly = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium' });

export function formatInt(n) {
  return integer.format(n);
}

export function formatDateTime(timestamp) {
  return dateTime.format(timestamp);
}

// "الآن"، "قبل ٥ دقائق"، "أمس"… then a plain date after a week.
export function formatRelative(timestamp) {
  const seconds = (timestamp - Date.now()) / 1000;
  const abs = Math.abs(seconds);
  if (abs < 45) return 'الآن';
  if (abs < 3600) return relative.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), 'hour');
  if (abs < 86400 * 7) return relative.format(Math.round(seconds / 86400), 'day');
  return dateOnly.format(timestamp);
}

export function formatBytes(bytes) {
  const units = ['بايت', 'كيلوبايت', 'ميغابايت', 'غيغابايت'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${decimal.format(value)} ${units[unit]}`;
}
