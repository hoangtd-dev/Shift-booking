import { awardReport } from './award.js';
import { freeSlots } from './availability.js';
import { addDays } from './dates.js';
import { daysIn } from './overtime.js';
import { inWeek, isPending, reviewProgress } from './format.js';
import { cycleStart } from './payroll.js';
import { groupByRegion } from './regions.js';
import { buildMatcher } from './names.js';
import { projectWeek, withoutLeave } from './recurrence.js';
import { isCancelled } from './shifts.js';

export const COVERAGE_FROM = 6; // giờ đầu tiên của lưới độ phủ
export const COVERAGE_TO = 22; // giờ kết thúc (không gồm)
export const HEAVY_HOURS = 35; // liệt kê người làm từ mức này trở lên
export const WEEKLY_LIMIT = 38; // 76 giờ / 2 tuần, như phần Warnings

/* Giờ của từng người trong 1 hoặc 2 tuần. Mỗi tuần lấy số lớn hơn giữa giờ theo lịch và giờ đã import ở trang Overtime.
   Hiện người từ mốc giờ trở lên, và mọi người được flag (⚑). `overtime` = null (vai trò không được xem) thì chỉ theo lịch. */
function workload(report, week, overtime, weeks, onLeave = new Set()) {
  const imported = [week, addDays(week, 7)].slice(0, weeks)
    .map((start) => {
      // kỳ 2 tuần: lấy đúng tuần trong kỳ; kỳ 1 tuần (bản cũ) thì khớp ngày bắt đầu
      for (const p of overtime?.periods || []) {
        if (daysIn(p) === 7 && p.start === start) return p;
        if (daysIn(p) === 14 && p.start === start) return p.weeks?.[0];
        if (daysIn(p) === 14 && addDays(p.start, 7) === start) return p.weeks?.[1];
      }
      return undefined;
    });
  const flagged = new Set(overtime?.flags.map((f) => f.staff));
  return report.map((r) => {
    const name = r.employee.userName;
    const plan = [r.total, r.fortnight - r.total];
    let used = false;
    const hours = imported.reduce((sum, p, i) => {
      const actual = p?.hours[name] || 0;
      if (actual > plan[i]) used = true;
      return sum + Math.max(plan[i], actual);
    }, 0);
    return { employee: r.employee, hours: Math.round(hours * 100) / 100, note: used ? 'imported' : 'schedule', mark: flagged.has(name) ? '⚑' : '', leave: onLeave.has(name) };
  }).filter((r) => r.mark || r.hours >= HEAVY_HOURS * weeks).sort((a, b) => b.hours - a.hours);
}

/* Số liệu tổng quan của một tuần. Hàm thuần: chỉ đọc dữ liệu, không lưu gì. */
export function overviewStats(data, week, overtime, anchor) {
  const match = buildMatcher(data.employees);
  const shifts = withoutLeave(data, projectWeek(data.shifts, week)).filter((s) => inWeek(s, week) && !isCancelled(s));
  const hours = shifts.reduce((n, s) => n + (Date.parse(`${s.originalShiftEnd}:00Z`) - Date.parse(`${s.originalShiftStart}:00Z`)) / 3600000, 0);

  const end = addDays(week, 6);
  const onLeave = new Set(data.holidays.filter((h) => h.startDate <= end && h.endDate >= week).flatMap((h) => match(h.name)));
  const leaveNames = (from, to) => new Set(data.holidays.filter((h) => h.startDate <= to && h.endDate >= from).flatMap((h) => match(h.name).map((e) => e.userName)));
  // 2 tuần = fortnight payroll chứa tuần đang chọn (giống trang Overtime)
  const cycle = anchor ? cycleStart(week, anchor) : week;

  const report = awardReport(data, week);
  const warned = report.filter((r) => r.issues.length)
    .sort((a, b) => (b.issues.some((i) => i.level === 'high') - a.issues.some((i) => i.level === 'high')) || b.issues.length - a.issues.length);

  const pending = data.employees.filter(isPending)
    .map((employee) => ({ employee, ...reviewProgress(employee) })).sort((a, b) => a.percent - b.percent);

  return {
    staff: data.employees.length,
    pending,
    shifts: shifts.length,
    hours,
    onLeave: onLeave.size,
    warned,
    workload: workload(report, week, overtime, 1, leaveNames(week, end)),
    cycle,
    workloadFortnight: workload(cycle === week ? report : awardReport(data, cycle), cycle, overtime, 2, leaveNames(cycle, addDays(cycle, 13))),
  };
}

/* Độ phủ: số nhân viên rảnh trọn từng giờ (06-22) của từng ngày trong tuần. cells[day][hour - COVERAGE_FROM] */
export function coverage(data, week, region = '') {
  const staff = region ? groupByRegion(data).find((g) => g.region === region)?.people.map((p) => p.employee) || [] : data.employees;
  const view = { ...data, shifts: withoutLeave(data, projectWeek(data.shifts, week)) };
  const cells = Array.from({ length: 7 }, () => new Array(COVERAGE_TO - COVERAGE_FROM).fill(0));
  const pad = (h) => String(h).padStart(2, '0');
  for (const e of staff) {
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

