import { memoByWeek } from './memo.js';
import { normName, buildMatcher } from './names.js';
import { addDays, weekdayOf, mondayOf } from './dates.js';
import { sortShifts, isCancelled } from './shifts.js';

/* Chu kỳ lặp: weekly (mặc định), fortnightly (tính từ tuần của ca), monthly (cùng thứ tự trong tháng,
   vd thứ 2 lần hai; ca rơi vào lần thứ 5 được hiểu là lần cuối tháng). */
export const frequencyOf = (s) => s.frequency || 'weekly';
const weekNumber = (date) => Math.round((Date.parse(mondayOf(date)) - Date.parse('1970-01-05')) / 604800000);
const nthInMonth = (date) => Math.ceil(Number(date.slice(8, 10)) / 7);

export function occursOn(shift, date) {
  const anchor = shift.originalShiftStart.slice(0, 10);
  const frequency = frequencyOf(shift);
  if (frequency === 'fortnightly') return Math.abs(weekNumber(date) - weekNumber(anchor)) % 2 === 0;
  if (frequency === 'monthly') {
    const n = nthInMonth(anchor);
    return n === 5 ? addDays(date, 7).slice(0, 7) !== date.slice(0, 7) : nthInMonth(date) === n;
  }
  return true;
}

// Hai ca cùng khóa này được coi là một ca lặp lại
export const patternKey = (s) => {
  const date = s.originalShiftStart.slice(0, 10);
  const frequency = frequencyOf(s);
  const phase = frequency === 'fortnightly' ? Math.abs(weekNumber(date)) % 2
    : frequency === 'monthly' ? nthInMonth(date) : '';
  return [weekdayOf(date), s.originalShiftStart.slice(11), s.originalShiftEnd.slice(11),
    s.eventResources.map((r) => normName(r.userFullName)).sort().join(','), s.eventScheduleAddress,
    frequency, phase].join('|');
};

// Mỗi ca lặp lại lấy 1 bản đại diện; có tuần không hủy thì ưu tiên bản không hủy
export function uniqueShifts(shifts) {
  const unique = new Map();
  for (const s of sortShifts(shifts).sort((a, b) => isCancelled(b) - isCancelled(a))) {
    unique.set(patternKey(s), s);
  }
  return [...unique.values()];
}

/* Ca lặp lại -> trải lên tuần bắt đầu từ `monday` (kèm tuần liền trước và sau cho ca qua đêm).
   Cùng thứ, giờ, người và địa chỉ ở nhiều tuần chỉ tính 1 lần. */
export const projectWeek = memoByWeek((shifts, monday) => {
  return sortShifts(uniqueShifts(shifts).flatMap((s) => {
    const date = s.originalShiftStart.slice(0, 10);
    const length = (Date.parse(s.originalShiftEnd.slice(0, 10)) - Date.parse(date)) / 86400000;
    return [-7, 0, 7].map((offset) => addDays(monday, weekdayOf(date) + offset))
      .filter((day) => occursOn(s, day))
      .map((day) => ({
        ...s,
        key: patternKey(s),
        originalShiftStart: `${day}T${s.originalShiftStart.slice(11)}`,
        originalShiftEnd: `${addDays(day, length)}T${s.originalShiftEnd.slice(11)}`,
      }));
  }));
});

/* Ngày nghỉ phép thì không có ca: gỡ người đang nghỉ khỏi ca ngày đó (ca không còn ai thì bỏ).
   Chỉ áp dụng khi hiển thị / tính toán, dữ liệu đã lưu giữ nguyên. */
export function withoutLeave(data, shifts) {
  if (!data.holidays.length) return shifts;
  const match = buildMatcher(data.employees);
  return shifts.flatMap((s) => {
    const date = s.originalShiftStart.slice(0, 10);
    const away = data.holidays.filter((x) => x.startDate <= date && x.endDate >= date);
    if (!away.length) return [s];
    const people = new Set(away.flatMap((x) => match(x.name)));
    const names = new Set(away.map((x) => normName(x.name)));
    const present = s.eventResources.filter((r) =>
      !names.has(normName(r.userFullName)) && !match(r.userFullName).some((e) => people.has(e)));
    if (present.length === s.eventResources.length) return [s];
    return present.length ? [{ ...s, eventResources: present }] : [];
  });
}
