import { str } from './text.js';
import { isPaidTravel, stripStreetNumber } from './address.js';
import { typesOfRecord } from './shiftProfile.js';
import { parseDate, normDateTime } from './dates.js';
import { parseRecords } from './records.js';
import { CLIENT_TYPES, SERVICE_TYPES, PERFORMANCE_OPTIONS, REVIEWS } from './format.js';

// ---------- Rút gọn từng loại record ----------
export function parseEmployees(text) {
  const records = [], errors = [];
  parseRecords(text, 'employees').forEach((r, i) => {
    const firstName = str(r && r.firstName), lastName = str(r && r.lastName);
    const userName = str(r && r.userName) || `${firstName} ${lastName}`.trim();
    if (!userName) return errors.push(`Staff record ${i + 1}: missing name.`);
    const userId = str(r.userId) === '' ? null : Number(r.userId);
    const record = { userId: Number.isFinite(userId) ? userId : null, userName, firstName, lastName };
    if (str(r.employmentType)) record.employmentType = str(r.employmentType);
    if (Array.isArray(r.unavailable)) record.unavailable = r.unavailable;
    if (str(r.gender)) record.gender = str(r.gender);
    if (str(r.source) === 'TCG') record.source = 'TCG';
    if (PERFORMANCE_OPTIONS.some(([v]) => v === str(r.performance))) record.performance = str(r.performance);
    // bản cũ chỉ có approved: true, tương đương đã duyệt cả hai mục
    for (const { id, onlyAuto } of REVIEWS) {
      if (onlyAuto) continue; // tính từ dữ liệu, không lưu
      if (str(r[id])) record[id] = str(r[id]);
      else if (r[id] === true || r.approved === true) record[id] = true;
    }
    if (Array.isArray(r.languages)) record.languages = r.languages.map(str).filter(Boolean);
    if (Array.isArray(r.clientTypes)) record.clientTypes = CLIENT_TYPES.filter((t) => r.clientTypes.map(str).includes(t));
    if (Array.isArray(r.serviceTypes)) record.serviceTypes = SERVICE_TYPES.filter((t) => r.serviceTypes.map(str).includes(t));
    records.push(record);
  });
  return { records, errors };
}

export const FREQUENCIES = ['weekly', 'fortnightly', 'monthly'];

// Chỉ lưu ca lặp lại có trạng thái nằm trong danh sách này
const STATUSES = ['published', 'cancelled', 'approved', 'invoiced'];
export const isWanted = (s) => STATUSES.includes(str(s.statusLabel).toLowerCase()) && s.isRecurred === true;

export function parseShifts(text) {
  const byId = new Map(), errors = [], skippedIds = new Set(), profiles = [];
  parseRecords(text, 'eventListDetails').forEach((r, i) => {
    const id = str(r && r.id);
    const start = normDateTime(r && r.originalShiftStart);
    const end = normDateTime(r && r.originalShiftEnd);
    if (!id || !start || !end) return errors.push(`Shift ${i + 1}: missing id or start/end time.`);
    const resources = Array.isArray(r.eventResources)
      ? r.eventResources.map((x) => str(x && x.userFullName))
      : str(r.userFullName || r.eventResources).split(';').map(str); // CSV
    const shift = {
      id: Number.isFinite(Number(id)) ? Number(id) : id,
      originalShiftStart: start,
      originalShiftEnd: end,
      statusLabel: str(r.statusLabel),
      clientType: str(r.clientType),
      isRecurred: r.isRecurred === true || str(r.isRecurred).toLowerCase() === 'true',
      eventResources: resources.filter(Boolean).map((userFullName) => ({ userFullName })),
      eventScheduleAddress: stripStreetNumber(str(r.eventScheduleAddress)),
    };
    // loại khách / dịch vụ lấy từ mọi ca không bị huỷ, kể cả ca không lặp lại (ca đó không được lưu vào lịch)
    if (!/cancel/i.test(shift.statusLabel)) {
      const types = typesOfRecord(isPaidTravel(r) ? { ...r, clientType: 'Travel paid' } : r, start, end);
      if (types.clientTypes.length || types.serviceTypes.length) shift.eventResources.forEach((x) => profiles.push({ name: x.userFullName, ...types }));
    }
    if (isPaidTravel(r)) Object.assign(shift, { clientType: 'Travel paid', swap: 'possible' });
    if (FREQUENCIES.includes(str(r.frequency))) shift.frequency = str(r.frequency);
    if (r.swap === 'possible') shift.swap = 'possible'; // mặc định impossible, không cần lưu
    // CSV có thể ghi mỗi nhân viên của cùng 1 ca trên 1 dòng
    const prev = byId.get(String(shift.id));
    if (prev && !Array.isArray(r.eventResources)) {
      const names = new Set(prev.eventResources.map((x) => x.userFullName));
      shift.eventResources = prev.eventResources.concat(shift.eventResources.filter((x) => !names.has(x.userFullName)));
    }
    if (!isWanted(shift)) {
      byId.delete(String(shift.id));
      skippedIds.add(String(shift.id));
      return;
    }
    skippedIds.delete(String(shift.id));
    byId.set(String(shift.id), shift);
  });
  return { records: [...byId.values()], errors, skippedIds: [...skippedIds], profiles };
}

export function parseHolidays(text) {
  const t = str(text).replace(/^﻿/, '');
  if (!t) throw new Error('There is no data to import.');
  let rows; // [tên, ngày đầu, ngày cuối, dòng gốc]
  if (t.startsWith('[')) {
    let data;
    try { data = JSON.parse(t); } catch (e) { throw new Error('Invalid JSON: ' + e.message); }
    rows = data.map((r) => [r.name, r.startDate, r.endDate, JSON.stringify(r)]);
  } else {
    const date = '"?(\\d{1,2}/\\d{1,2}/\\d{4}|\\d{4}-\\d{1,2}-\\d{1,2})"?';
    const re = new RegExp(`^(.*?)[\\s,;]+${date}[\\s,;]+${date}[\\s,;]*$`);
    rows = t.split(/\r?\n/).filter((l) => l.trim()).map((line) => {
      const m = line.trim().match(re);
      return m ? [m[1].replace(/^"|"$/g, ''), m[2], m[3], line] : [null, null, null, line];
    });
  }
  const records = [], errors = [];
  rows.forEach(([name, a, b, line], i) => {
    const startDate = parseDate(a), endDate = parseDate(b);
    if (i === 0 && !/\d/.test(line)) return; // dòng tiêu đề
    if (!str(name) || !startDate || !endDate || endDate < startDate) {
      return errors.push(`Line ${i + 1} could not be read: "${line.trim()}"`);
    }
    records.push({ name: str(name).replace(/\s+/g, ' '), startDate, endDate });
  });
  return { records, errors };
}
