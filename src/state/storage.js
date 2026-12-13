import { cleanShifts } from '../lib/address.js';
import { parseLogs, parseMembers } from '../lib/workload.js';
import { parseDocuments } from '../lib/documents.js';
import { isWanted, parseEmployees, parseHolidays, parseShifts } from '../lib/parsers.js';

// Các danh sách dữ liệu, lưu ở server
export const KEYS = ['employees', 'shifts', 'holidays', 'documents', 'teamMembers', 'emailLogs'];
export const ADMIN_KEYS = ['teamMembers', 'emailLogs']; // dashboard: chỉ admin được xuất / nhập
const PARSERS = { employees: parseEmployees, shifts: parseShifts, holidays: parseHolidays };

// Chuẩn hóa dữ liệu server trả về: thiếu khóa (vai trò không được đọc) thì là danh sách rỗng
export function normalise(raw) {
  const data = {};
  for (const key of KEYS) data[key] = Array.isArray(raw[key]) ? raw[key] : [];
  data.documents = parseDocuments(data.documents); // bản cũ: thêm type, bỏ sub-category
  data.shifts = cleanShifts(data.shifts.filter(isWanted)); // gỡ các ca không thỏa điều kiện, bỏ số nhà
  return data;
}

export function downloadBackup(data, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `roster-backup-${name}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Luôn cùng một tên: backup.zip, để Sync và việc chọn file không phải đổi theo ngày / vai trò
export function downloadZip(bytes) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'backup.zip' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Đi qua parser để chắc chắn dữ liệu đúng định dạng
export function parseBackup(text) {
  const backup = JSON.parse(text);
  const present = KEYS.filter((k) => Array.isArray(backup[k]));
  if (!present.length) throw new Error('This file is not a backup from this app.');
  const clean = {};
  for (const key of present) {
    const list = backup[key];
    if (key === 'documents') clean.documents = parseDocuments(list);
    else if (key === 'teamMembers') clean.teamMembers = parseMembers(list);
    else if (key === 'emailLogs') clean.emailLogs = parseLogs(list);
    else clean[key] = list.length ? PARSERS[key](JSON.stringify(list)).records : [];
  }
  if (Number.isInteger(backup.year)) clean.year = backup.year;
  return clean;
}
