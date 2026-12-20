// Project data: creation, validation, saving, and backup files.

import { APP_VERSION, LOCALE } from '../config.js';
import { UserError } from '../errors.js';
import { dbDelete, dbGet, dbGetAll, dbPut } from './db.js';
import { requestPersistence } from './persistence.js';

const STORE = 'projects';

// Bump when the project structure changes, and upgrade old data in normalizeProject().
export const SCHEMA_VERSION = 1;

export const NAME_MAX = 80;
export const DESCRIPTION_MAX = 500;
export const DEFAULT_FPS = 30;

export const FORMATS = Object.freeze({
  vertical: Object.freeze({ id: 'vertical', ratio: [9, 16], width: 1080, height: 1920 }),
  horizontal: Object.freeze({ id: 'horizontal', ratio: [16, 9], width: 1920, height: 1080 }),
});

const BACKUP_KIND = 'stickman-studio/project';
const BACKUP_VERSION = 1;

export function getFormat(project) {
  return FORMATS[project?.format] ?? FORMATS.vertical;
}

export function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const charCount = (text) => Array.from(text).length;
const localNumber = (n) => n.toLocaleString(LOCALE);

// Returns an object of Arabic error messages by field name; empty when the input is valid.
export function validateProjectInput({ name, format, description }) {
  const errors = {};
  const cleanName = (name ?? '').trim();
  if (!cleanName) errors.name = 'اكتب اسمًا للمشروع.';
  else if (charCount(cleanName) > NAME_MAX) errors.name = `الاسم أطول من ${localNumber(NAME_MAX)} حرفًا.`;
  if (!FORMATS[format]) errors.format = 'اختر مقاس الفيديو.';
  if (charCount((description ?? '').trim()) > DESCRIPTION_MAX) {
    errors.description = `الوصف أطول من ${localNumber(DESCRIPTION_MAX)} حرف.`;
  }
  return errors;
}

export function createProject({ name, format, description = '' }) {
  const now = Date.now();
  return normalizeProject({
    id: newId(),
    schemaVersion: SCHEMA_VERSION,
    name,
    description,
    format,
    fps: DEFAULT_FPS,
    createdAt: now,
    updatedAt: now,
  });
}

// Cleans stored or imported data into a valid project, or throws a UserError.
export function normalizeProject(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new UserError('بيانات المشروع غير صالحة.');
  }
  const version = Number.isInteger(raw.schemaVersion) ? raw.schemaVersion : 1;
  if (version > SCHEMA_VERSION) {
    throw new UserError('هذا المشروع محفوظ بإصدار أحدث من الاستوديو. حدّث الصفحة ثم حاول مرة أخرى.');
  }
  const name = cleanText(raw.name, NAME_MAX);
  if (!name) throw new UserError('بيانات المشروع ناقصة: لا يوجد اسم للمشروع.');

  const createdAt = validTime(raw.createdAt) ?? Date.now();
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : newId(),
    schemaVersion: SCHEMA_VERSION,
    name,
    description: cleanText(raw.description, DESCRIPTION_MAX),
    format: FORMATS[raw.format] ? raw.format : FORMATS.vertical.id,
    fps: Number.isInteger(raw.fps) && raw.fps >= 1 && raw.fps <= 120 ? raw.fps : DEFAULT_FPS,
    createdAt,
    updatedAt: validTime(raw.updatedAt) ?? createdAt,
  };
}

function cleanText(value, max) {
  if (typeof value !== 'string') return '';
  return Array.from(value.trim()).slice(0, max).join('');
}

function validTime(value) {
  return Number.isFinite(value) && value > 0 ? value : null;
}

// ---- Saved projects ----

export async function listProjects() {
  const rows = await dbGetAll(STORE);
  const projects = [];
  for (const row of rows) {
    try {
      projects.push(normalizeProject(row));
    } catch (err) {
      console.warn('Skipping unreadable project', row?.id, err);
    }
  }
  return projects.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProject(id) {
  const row = await dbGet(STORE, id);
  return row ? normalizeProject(row) : null;
}

export async function saveNewProject(project) {
  await dbPut(STORE, project);
  await requestPersistence();
  return project;
}

export async function updateProject(id, changes) {
  const current = await getProject(id);
  if (!current) throw new UserError('المشروع غير موجود. ربما حُذف من نافذة أخرى.');
  const next = normalizeProject({
    ...current,
    ...changes,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: Date.now(),
  });
  await dbPut(STORE, next);
  return next;
}

export async function deleteProject(id) {
  await dbDelete(STORE, id);
}

export async function duplicateProject(id) {
  const source = await getProject(id);
  if (!source) throw new UserError('المشروع غير موجود. ربما حُذف من نافذة أخرى.');
  const now = Date.now();
  const suffix = ' (نسخة)';
  const base = Array.from(source.name).slice(0, NAME_MAX - charCount(suffix)).join('');
  const copy = { ...source, id: newId(), name: base + suffix, createdAt: now, updatedAt: now };
  await dbPut(STORE, copy);
  return copy;
}

// ---- Backup files ----

export function createBackup(project) {
  return JSON.stringify(
    {
      kind: BACKUP_KIND,
      backupVersion: BACKUP_VERSION,
      appVersion: APP_VERSION,
      exportedAt: new Date().toISOString(),
      project,
    },
    null,
    2,
  );
}

export function backupFileName(project) {
  const safeName =
    project.name
      .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 40) || 'project';
  const date = new Date().toISOString().slice(0, 10);
  return `stickman-${safeName}-${date}.json`;
}

// Reads a backup file. The project always gets a new id, so importing never overwrites anything.
export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new UserError('تعذّرت قراءة الملف. تأكد أنه نسخة احتياطية سليمة من الاستوديو.');
  }
  if (data?.kind !== BACKUP_KIND) {
    throw new UserError('هذا الملف ليس نسخة احتياطية من استوديو ستيك مان.');
  }
  if (!Number.isInteger(data.backupVersion) || data.backupVersion > BACKUP_VERSION) {
    throw new UserError('هذه النسخة الاحتياطية من إصدار أحدث من الاستوديو. حدّث الصفحة ثم حاول مرة أخرى.');
  }
  const project = normalizeProject(data.project);
  return { ...project, id: newId(), updatedAt: Date.now() };
}

export async function importBackup(text) {
  const project = parseBackup(text);
  await dbPut(STORE, project);
  await requestPersistence();
  return project;
}
