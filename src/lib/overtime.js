import { checkAward } from './award.js';
import { addDays, minutes, mondayOf, normDateTime, weekdayOf } from './dates.js';
import { buildMatcher } from './names.js';
import { parseRecords } from './records.js';
import { str } from './text.js';

// Chỉ tính ca có các trạng thái này
const COUNTED = ['published', 'invoiced', 'approved'];

const DAILY_LIMIT = 10; // giờ mỗi ngày
const FORTNIGHT_LIMIT = 76; // giờ mỗi chu kỳ 2 tuần

// Số giờ làm trong ngày (đoạn chồng tính 1 lần)
function hoursOf(shifts) {
  let total = 0, end = -Infinity;
  for (const [a, b] of shifts.map((s) => [minutes(s.originalShiftStart), minutes(s.originalShiftEnd)]).sort((x, y) => x[0] - y[0])) {
    total += Math.max(0, b - Math.max(a, end));
    end = Math.max(end, b);
  }
  return total / 60;
}

/* Giờ overtime theo từng ngày của 1 người trong chu kỳ: phần quá 10 giờ/ngày, hoặc phần đẩy tổng quá 76 giờ/fortnight
   (không tính 2 lần). Mỗi ngày: 2 giờ đầu x1.5, sau đó x2; Chủ nhật x2 hết. days: [{ date, hours }] theo thứ tự ngày.
   Trả về [{ date, at15, at20 }]. */
export function overtimeByDay(days) {
  let ordinary = 0;
  return days.map(({ date, hours }) => {
    const usual = Math.min(hours, DAILY_LIMIT, Math.max(0, FORTNIGHT_LIMIT - ordinary));
    ordinary += usual;
    const over = hours - usual;
    const at15 = weekdayOf(date) === 6 ? 0 : Math.min(over, 2);
    return { date, at15, at20: over - at15 };
  });
}

/* Đọc dữ liệu ca thực tế của 1 chu kỳ 2 tuần, bắt đầu từ thứ 2 `from`.
   Lấy mọi ca Published / Invoiced / Approved (kể cả ca không lặp lại). Giờ tính giống "Hours this week" (đoạn chồng tính 1 lần).
   Giờ ca lấy theo giờ đã chỉnh (originalAmendedStartDate / originalAmendedEndDate); ca không có thì dùng giờ lịch.
   weeks[i] = { hours: {tên: giờ}, overtime: {tên: [giờ x1.5, giờ x2]} }; hours = tổng 2 tuần. */
export function readPeriod(employees, text, from) {
  if (!from || mondayOf(from) !== from) throw new Error('The period must start on a Monday.');
  const to = addDays(from, 13);
  const shifts = parseRecords(text, 'eventListDetails').flatMap((r) => {
    const start = normDateTime(r?.originalAmendedStartDate) || normDateTime(r?.originalShiftStart);
    const end = normDateTime(r?.originalAmendedEndDate) || normDateTime(r?.originalShiftEnd);
    if (!start || !end || !COUNTED.includes(str(r.statusLabel).toLowerCase())) return [];
    const names = Array.isArray(r.eventResources) ? r.eventResources.map((x) => str(x?.userFullName)) : str(r.userFullName || r.eventResources).split(';').map(str);
    return [{ id: str(r.id), originalShiftStart: start, originalShiftEnd: end, statusLabel: str(r.statusLabel), eventResources: names.filter(Boolean).map((userFullName) => ({ userFullName })) }];
  });
  if (!shifts.length) throw new Error('No Published, Invoiced or Approved shifts found in this data.');
  const inRange = shifts.filter((s) => { const d = s.originalShiftStart.slice(0, 10); return d >= from && d <= to; });
  if (!inRange.length) throw new Error('No shifts in that fortnight.');

  // cùng một ca bị dán 2 lần chỉ tính 1
  const unique = [...new Map(inRange.map((s, i) => [s.id ? `${s.id}|${s.originalShiftStart}` : i, s])).values()];
  const match = buildMatcher(employees);
  const unmatched = [...new Set(unique.flatMap((s) => s.eventResources.map((r) => r.userFullName)))].filter((n) => !match(n).length).sort();
  const round = (n) => Math.round(n * 100) / 100;
  const hours = {};
  const mondays = [from, addDays(from, 7)];
  const weeks = mondays.map((monday) => {
    const week = { hours: {}, overtime: {} };
    for (const r of checkAward({ employees, holidays: [] }, unique, monday)) {
      const name = r.employee.userName;
      if (r.total) week.hours[name] = round(r.total);
      hours[name] = (hours[name] || 0) + r.total;
    }
    return week;
  });
  const byStaff = new Map(); // tên -> ngày -> ca
  for (const s of unique) {
    const date = s.originalShiftStart.slice(0, 10);
    for (const e of new Set(s.eventResources.flatMap((r) => match(r.userFullName)))) {
      const days = byStaff.get(e.userName) || new Map();
      byStaff.set(e.userName, days.set(date, [...(days.get(date) || []), s]));
    }
  }
  for (const [name, days] of byStaff) {
    const list = [...days].sort((a, b) => a[0].localeCompare(b[0])).map(([date, mine]) => ({ date, hours: hoursOf(mine) }));
    for (const d of overtimeByDay(list)) {
      if (!d.at15 && !d.at20) continue;
      const week = weeks[d.date < mondays[1] ? 0 : 1];
      week.overtime[name] = (week.overtime[name] || [0, 0]).map((n, i) => round(n + (i ? d.at20 : d.at15)));
    }
  }
  for (const name of Object.keys(hours)) { if (hours[name]) hours[name] = round(hours[name]); else delete hours[name]; }
  return { start: from, end: to, hours, weeks, unmatched, outside: shifts.length - inRange.length };
}

// Giờ / overtime của 1 phần kỳ: view = 0 | 1 (tuần thứ mấy) hoặc 'all'. Kỳ cũ 1 tuần không có `weeks` thì chỉ có 'all'.
export function periodView(period, view = 'all') {
  const weeks = Array.isArray(period.weeks) ? period.weeks : [];
  if (view !== 'all' && weeks[view]) return { hours: weeks[view].hours || {}, overtime: weeks[view].overtime || {}, days: 7 };
  const overtime = {};
  for (const w of weeks) {
    for (const [name, counts] of Object.entries(w.overtime || {})) overtime[name] = (overtime[name] || [0, 0]).map((n, i) => Math.round((n + counts[i]) * 100) / 100);
  }
  return { hours: period.hours, overtime, days: daysIn(period) };
}

// Kỳ 1 tuần: gộp với kỳ của tuần còn lại trong cùng fortnight (start = thứ 2 đầu fortnight).
// missing = thứ 2 của tuần chưa được import, null nếu đủ 2 tuần.
export function fortnightHours(periods, start) {
  const hours = {};
  let missing = null;
  for (const monday of [start, addDays(start, 7)]) {
    const week = periods.find((p) => p.start === monday && daysIn(p) === 7);
    if (!week) missing = monday;
    for (const [name, n] of Object.entries(week?.hours || {})) hours[name] = Math.round(((hours[name] || 0) + n) * 100) / 100;
  }
  return { hours, missing };
}

// Bản lưu rất cũ chỉ có `weeks` là số tuần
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
