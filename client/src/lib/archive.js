import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

/* Bản sao lưu là file .zip, mỗi tính năng một file JSON riêng. */
export const FILES = {
  employees: 'staff.json',
  shifts: 'schedule.json',
  holidays: 'leave.json',
  documents: 'documents.json',
  teamMembers: 'team.json',
  emailLogs: 'emails.json',
};

// Dữ liệu mỗi vai trò được xuất / nhập. Staff không có dữ liệu Dashboard (team, emails).
export const ROLE_KEYS = {
  admin: ['employees', 'shifts', 'holidays', 'documents', 'teamMembers', 'emailLogs'],
  staff: ['employees', 'shifts', 'holidays', 'documents'],
};
export const DATA_LABELS = {
  employees: 'Staff', shifts: 'Schedule', holidays: 'Leave', documents: 'Documents',
  teamMembers: 'Team (Dashboard)', emailLogs: 'Emails (Dashboard)',
};
export const ROLE_LABELS = { admin: 'Admin (everything)', staff: 'Staff (no Dashboard data)' };
export const roleOf = (username) => (username === 'staff' ? 'staff' : 'admin');

// keys: các loại dữ liệu người dùng chọn; chỉ lấy phần vai trò đó được phép
export function buildZip(data, role, meta = {}, keys = ROLE_KEYS[role]) {
  const files = { 'meta.json': strToU8(JSON.stringify({ app: 'roster', role, exportedAt: new Date().toISOString(), ...meta }, null, 2)) };
  for (const key of ROLE_KEYS[role].filter((k) => keys.includes(k))) {
    if (Array.isArray(data[key])) files[FILES[key]] = strToU8(JSON.stringify(data[key], null, 2));
  }
  return zipSync(files);
}

// .zip -> chuỗi JSON dạng backup cũ ({employees, shifts, ...}) để dùng lại parseBackup
export function zipToBackupText(bytes) {
  let files;
  try { files = unzipSync(bytes); } catch { throw new Error('This file is not a valid zip.'); }
  const backup = {};
  for (const [key, name] of Object.entries(FILES)) {
    if (files[name]) backup[key] = JSON.parse(strFromU8(files[name]));
  }
  if (files['meta.json']) {
    const { year } = JSON.parse(strFromU8(files['meta.json']));
    if (Number.isInteger(year)) backup.year = year;
  }
  return JSON.stringify(backup);
}

// File .zip (mới) hoặc .json (bản cũ) -> chuỗi JSON
export async function fileToBackupText(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return bytes[0] === 0x50 && bytes[1] === 0x4b ? zipToBackupText(bytes) : strFromU8(bytes);
}
