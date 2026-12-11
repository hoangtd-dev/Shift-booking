import { awardReport } from './award.js';
import { freeSlots, unmatchedNames } from './availability.js';
import { addDays } from './dates.js';
import { inWeek, isPending, reviewProgress } from './format.js';
import { buildMatcher } from './names.js';
import { projectWeek, uniqueShifts, withoutLeave } from './recurrence.js';
import { isCancelled } from './shifts.js';
import { swapOf } from './swap.js';

export const COVERAGE_FROM = 6; // giờ đầu tiên của lưới độ phủ
export const COVERAGE_TO = 22; // giờ kết thúc (không gồm)
export const WEEKLY_LIMIT = 38; // 76 giờ / 2 tuần, như phần Warnings

/* Số liệu tổng quan của một tuần. Hàm thuần: chỉ đọc dữ liệu, không lưu gì. */
export function overviewStats(data, week) {
  const match = buildMatcher(data.employees);
  const shifts = withoutLeave(data, projectWeek(data.shifts, week)).filter((s) => inWeek(s, week) && !isCancelled(s));
  const hours = shifts.reduce((n, s) => n + (Date.parse(`${s.originalShiftEnd}:00Z`) - Date.parse(`${s.originalShiftStart}:00Z`)) / 3600000, 0);

  const end = addDays(week, 6);
  const onLeave = new Set(data.holidays.filter((h) => h.startDate <= end && h.endDate >= week).flatMap((h) => match(h.name)));

  const report = awardReport(data, week);
  const warned = report.filter((r) => r.issues.length)
    .sort((a, b) => (b.issues.some((i) => i.level === 'high') - a.issues.some((i) => i.level === 'high')) || b.issues.length - a.issues.length);

  const patterns = uniqueShifts(data.shifts).filter((s) => !isCancelled(s));
  const pending = data.employees.filter(isPending)
    .map((employee) => ({ employee, ...reviewProgress(employee) })).sort((a, b) => a.percent - b.percent);
  const unmatched = unmatchedNames(data);

  return {
    staff: data.employees.length,
    pending,
    shifts: shifts.length,
    hours,
    onLeave: onLeave.size,
    warned,
    hasHigh: warned.some((r) => r.issues.some((i) => i.level === 'high')),
    swapPossible: patterns.filter((s) => swapOf(s) === 'possible').length,
    noAddress: patterns.filter((s) => !(s.eventScheduleAddress || '').trim()).length,
    unmatched: [...new Set([...unmatched.shifts, ...unmatched.holidays])],
    workload: report.slice().sort((a, b) => b.total - a.total).slice(0, 8),
  };
}

/* Độ phủ: số nhân viên rảnh trọn từng giờ (06-22) của từng ngày trong tuần. cells[day][hour - COVERAGE_FROM] */
export function coverage(data, week) {
  const view = { ...data, shifts: withoutLeave(data, projectWeek(data.shifts, week)) };
  const cells = Array.from({ length: 7 }, () => new Array(COVERAGE_TO - COVERAGE_FROM).fill(0));
  const pad = (h) => String(h).padStart(2, '0');
  for (const e of data.employees) {
    for (const slot of freeSlots(view, e, week, addDays(week, 7), `${pad(COVERAGE_FROM)}:00`, `${pad(COVERAGE_TO)}:00`)) {
      const day = Math.round((Date.parse(slot.start.slice(0, 10)) - Date.parse(week)) / 86400000);
      if (day < 0 || day > 6) continue;
      for (let h = COVERAGE_FROM; h < COVERAGE_TO; h++) {
        if (slot.start <= `${slot.start.slice(0, 10)}T${pad(h)}:00` && slot.end >= `${slot.start.slice(0, 10)}T${pad(h + 1)}:00`) cells[day][h - COVERAGE_FROM]++;
      }
    }
  }
  return cells;
}
