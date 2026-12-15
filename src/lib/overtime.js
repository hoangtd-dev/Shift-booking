import { checkAward } from './award.js';
import { addDays, normDateTime } from './dates.js';
import { buildMatcher } from './names.js';
import { parseRecords } from './records.js';
import { str } from './text.js';

export const MAX_DAYS = 62;

/* Đọc dữ liệu ca thực tế và tính giờ từng người trong khoảng ngày [from, to].
   Lấy mọi ca không bị huỷ (kể cả ca không lặp lại). Giờ tính giống "Hours this week" (đoạn chồng tính 1 lần). */
export function readPeriod(employees, text, from, to) {
  if (!from || !to || to < from) throw new Error('Choose a valid From and To date.');
  if (daysIn({ start: from, end: to }) > MAX_DAYS) throw new Error(`Choose at most ${MAX_DAYS} days.`);
  const shifts = parseRecords(text, 'eventListDetails').flatMap((r) => {
    const start = normDateTime(r?.originalShiftStart), end = normDateTime(r?.originalShiftEnd);
    if (!start || !end || /cancel/i.test(str(r.statusLabel))) return [];
    const names = Array.isArray(r.eventResources) ? r.eventResources.map((x) => str(x?.userFullName)) : str(r.userFullName || r.eventResources).split(';').map(str);
    return [{ id: str(r.id), originalShiftStart: start, originalShiftEnd: end, statusLabel: str(r.statusLabel), eventResources: names.filter(Boolean).map((userFullName) => ({ userFullName })) }];
  });
  if (!shifts.length) throw new Error('No shifts found in this data.');
  const inRange = shifts.filter((s) => { const d = s.originalShiftStart.slice(0, 10); return d >= from && d <= to; });
  if (!inRange.length) throw new Error('No shifts between those dates.');

  // cùng một ca bị dán 2 lần chỉ tính 1
  const unique = [...new Map(inRange.map((s, i) => [s.id ? `${s.id}|${s.originalShiftStart}` : i, s])).values()];
  const match = buildMatcher(employees);
  const unmatched = [...new Set(unique.flatMap((s) => s.eventResources.map((r) => r.userFullName)))].filter((n) => !match(n).length).sort();
  const hours = {};
  // cộng theo từng đoạn 7 ngày tính từ ngày bắt đầu
  for (let day = from; day <= to; day = addDays(day, 7)) {
    for (const r of checkAward({ employees, holidays: [] }, unique, day)) {
      if (r.total) hours[r.employee.userName] = Math.round(((hours[r.employee.userName] || 0) + r.total) * 100) / 100;
    }
  }
  return { start: from, end: to, hours, unmatched, outside: shifts.length - inRange.length };
}

// Bản lưu cũ chỉ có `weeks`
export const periodEnd = (p) => p.end || addDays(p.start, p.weeks * 7 - 1);
export const daysIn = (p) => Math.round((Date.parse(periodEnd(p)) - Date.parse(p.start)) / 86400000) + 1;
export const periodId = (p) => p.id || `${p.start}_${periodEnd(p)}`;
export const periodKind = (p) => ({ 7: 'Week', 14: 'Fortnight' }[daysIn(p)] || `${daysIn(p)} days`);

// Kỳ liền trước có cùng số ngày
export const previousPeriod = (periods, current) => periods.filter((p) => daysIn(p) === daysIn(current) && p.start < current.start).pop() || null;

// So giờ 2 kỳ của 1 người; không có kỳ trước thì change = null
export function compare(current, previous, name) {
  const now = current?.hours[name] || 0;
  if (!previous) return { now, before: null, change: null, percent: null };
  const before = previous.hours[name] || 0;
  const change = Math.round((now - before) * 100) / 100;
  return { now, before, change, percent: before ? Math.round((change / before) * 100) : null };
}
