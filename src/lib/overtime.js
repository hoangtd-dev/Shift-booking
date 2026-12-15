import { checkAward } from './award.js';
import { addDays, mondayOf, normDateTime } from './dates.js';
import { buildMatcher } from './names.js';
import { parseRecords } from './records.js';
import { str } from './text.js';

/* Đọc dữ liệu ca thực tế của 1 tuần hoặc fortnight và tính giờ từng người.
   Lấy mọi ca không bị huỷ (kể cả ca không lặp lại). Giờ tính giống "Hours this week" (đoạn chồng tính 1 lần). */
export function readPeriod(employees, text) {
  const shifts = parseRecords(text, 'eventListDetails').flatMap((r) => {
    const start = normDateTime(r?.originalShiftStart), end = normDateTime(r?.originalShiftEnd);
    if (!start || !end || /cancel/i.test(str(r.statusLabel))) return [];
    const names = Array.isArray(r.eventResources) ? r.eventResources.map((x) => str(x?.userFullName)) : str(r.userFullName || r.eventResources).split(';').map(str);
    return [{ id: str(r.id), originalShiftStart: start, originalShiftEnd: end, statusLabel: str(r.statusLabel), eventResources: names.filter(Boolean).map((userFullName) => ({ userFullName })) }];
  });
  if (!shifts.length) throw new Error('No shifts found in this data.');

  const mondays = [...new Set(shifts.map((s) => mondayOf(s.originalShiftStart.slice(0, 10))))].sort();
  const start = mondays[0];
  const weeks = mondays[mondays.length - 1] === start ? 1 : 2;
  if (weeks === 2 && mondays[mondays.length - 1] !== addDays(start, 7)) throw new Error('The data must cover one week or one fortnight (two weeks in a row).');

  // cùng một ca bị dán 2 lần chỉ tính 1
  const unique = [...new Map(shifts.map((s, i) => [s.id ? `${s.id}|${s.originalShiftStart}` : i, s])).values()];
  const match = buildMatcher(employees);
  const unmatched = [...new Set(unique.flatMap((s) => s.eventResources.map((r) => r.userFullName)))].filter((n) => !match(n).length).sort();
  const hours = {};
  for (let w = 0; w < weeks; w++) {
    for (const r of checkAward({ employees, holidays: [] }, unique, addDays(start, w * 7))) {
      if (r.total) hours[r.employee.userName] = Math.round(((hours[r.employee.userName] || 0) + r.total) * 100) / 100;
    }
  }
  return { start, weeks, hours, unmatched };
}

export const periodEnd = (p) => addDays(p.start, p.weeks * 7 - 1);

// Kỳ liền trước cùng độ dài (tuần so với tuần, fortnight so với fortnight)
export const previousPeriod = (periods, current) => periods.filter((p) => p.weeks === current.weeks && p.start < current.start).pop() || null;

// So giờ 2 kỳ của 1 người; không có kỳ trước thì change = null
export function compare(current, previous, name) {
  const now = current?.hours[name] || 0;
  if (!previous) return { now, before: null, change: null, percent: null };
  const before = previous.hours[name] || 0;
  const change = Math.round((now - before) * 100) / 100;
  return { now, before, change, percent: before ? Math.round((change / before) * 100) : null };
}
