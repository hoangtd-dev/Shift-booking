import { parseLogs, parseMembers } from '../lib/workload.js';
import { parseDocuments } from '../lib/documents.js';
import { isWanted, parseEmployees, parseHolidays, parseShifts } from '../lib/parsers.js';

// Khóa localStorage và định dạng dữ liệu giữ nguyên như bản cũ
export const KEYS = ['employees', 'shifts', 'holidays', 'documents', 'teamMembers', 'emailLogs'];
export const ADMIN_KEYS = ['teamMembers', 'emailLogs']; // dashboard: chỉ admin được xuất / nhập
const REQUIRED = ['employees', 'shifts', 'holidays']; // backup cũ chưa có documents
const PARSERS = { employees: parseEmployees, shifts: parseShifts, holidays: parseHolidays };

export function write(changes) {
  try {
    for (const [key, list] of Object.entries(changes)) localStorage.setItem(key, JSON.stringify(list));
  } catch {
    throw new Error('Could not save: browser storage is full or blocked. Export a backup, then delete old shifts.');
  }
}

export function load() {
  const data = {};
  const errors = [];
  for (const key of KEYS) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || '[]');
      data[key] = Array.isArray(v) ? v : [];
    } catch {
      data[key] = [];
      errors.push(`Could not read the saved "${key}" data.`);
    }
  }
  data.documents = parseDocuments(data.documents); // bản cũ: thêm type, bỏ sub-category
  // gỡ các ca không thỏa điều kiện, kể cả dữ liệu lưu từ trước
  const wanted = data.shifts.filter(isWanted);
  if (wanted.length !== data.shifts.length) {
    data.shifts = wanted;
    try { write({ shifts: wanted }); } catch (e) { errors.push(e.message); }
  }
  return { data, errors };
}

export function downloadBackup(data, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `roster-backup-${name}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadZip(bytes, name) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `roster-backup-${name}.zip` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Đi qua parser để chắc chắn dữ liệu đúng định dạng
export function parseBackup(text) {
  const backup = JSON.parse(text);
  if (!REQUIRED.every((k) => Array.isArray(backup[k]))) throw new Error('This file is not a backup from this app.');
  const clean = Object.fromEntries(REQUIRED.map((k) =>
    [k, backup[k].length ? PARSERS[k](JSON.stringify(backup[k])).records : []]));
  if (Array.isArray(backup.documents)) clean.documents = parseDocuments(backup.documents);
  if (Array.isArray(backup.teamMembers)) clean.teamMembers = parseMembers(backup.teamMembers);
  if (Array.isArray(backup.emailLogs)) clean.emailLogs = parseLogs(backup.emailLogs);
  if (Number.isInteger(backup.year)) clean.year = backup.year;
  return clean;
}
