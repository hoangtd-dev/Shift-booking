import { buildMatcher } from './names.js';
import { addDays, minutes } from './dates.js';
import { sortShifts, isCancelled } from './shifts.js';

/* Giờ bận riêng lặp lại theo thứ (employee.unavailable: [{day: 0 = thứ 2, start, end, note}])
   trải ra các ngày từ `from` đến `to` (không gồm `to`). Kết thúc <= bắt đầu = sang hôm sau. */
export function busyBlocks(employee, from, to) {
  const blocks = [];
  for (let d = from; d < to; d = addDays(d, 1)) {
    const weekday = (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7;
    for (const u of employee.unavailable || []) {
      if (u.day !== weekday) continue;
      blocks.push({
        originalShiftStart: `${d}T${u.start}`,
        originalShiftEnd: `${u.end <= u.start ? addDays(d, 1) : d}T${u.end}`,
        note: u.note || '',
      });
    }
  }
  return blocks;
}

/* Giờ kết thúc <= giờ bắt đầu nghĩa là ca qua đêm sang ngày hôm sau. */
export function findAvailable(data, { date, start, end, ignoreCancelled = true }) {
  const overnight = end <= start;
  const from = `${date}T${start}`;
  const to = `${overnight ? addDays(date, 1) : date}T${end}`;
  const lastDate = overnight && end !== '00:00' ? addDays(date, 1) : date;
  const match = buildMatcher(data.employees);

  const shiftsOf = new Map(data.employees.map((e) => [e, []]));
  for (const s of sortShifts(data.shifts)) {
    if (ignoreCancelled && isCancelled(s)) continue;
    const people = new Set(s.eventResources.flatMap((r) => match(r.userFullName)));
    people.forEach((e) => shiftsOf.get(e).push(s));
  }
  const onLeave = new Set(data.holidays
    .filter((h) => h.startDate <= lastDate && h.endDate >= date)
    .flatMap((h) => match(h.name)));

  const free = [], busy = [], holiday = [];
  for (const e of data.employees) {
    if (onLeave.has(e)) { holiday.push(e); continue; }
    const mine = shiftsOf.get(e);
    const clash = mine.concat(busyBlocks(e, addDays(date, -1), addDays(date, 2)))
      .filter((s) => s.originalShiftStart < to && s.originalShiftEnd > from);
    if (clash.length) { busy.push({ employee: e, shifts: clash }); continue; }
    // Các ca có phần nằm trong ngày tìm, gần khung giờ nhất đứng đầu
    const gap = (s) => s.originalShiftEnd <= from
      ? minutes(from) - minutes(s.originalShiftEnd)
      : minutes(s.originalShiftStart) - minutes(to);
    const sameDay = mine
      .filter((s) => s.originalShiftStart < `${addDays(date, 1)}T00:00` && s.originalShiftEnd > `${date}T00:00`)
      .sort((a, b) => gap(a) - gap(b));
    free.push({ employee: e, nearest: sameDay[0] || null, gap: sameDay[0] ? gap(sameDay[0]) : null, others: sameDay.slice(1) });
  }
  free.sort((a, b) => a.employee.userName.localeCompare(b.employee.userName, 'vi'));
  return { free, busy, holiday, overnight };
}

// Tên có trong ca làm / nghỉ phép nhưng không khớp nhân viên nào
export function unmatchedNames(data) {
  const match = buildMatcher(data.employees);
  const missing = (names) => [...new Set(names)].filter((n) => !match(n).length).sort();
  return {
    shifts: missing(data.shifts.flatMap((s) => s.eventResources.map((r) => r.userFullName))),
    holidays: missing(data.holidays.map((h) => h.name)),
  };
}

/* Khoảng rảnh của 1 nhân viên trong từng ngày [from, to), trong khung giờ dayStart-dayEnd.
   Ngày nghỉ phép không có giờ rảnh. */
export function freeSlots(data, employee, from, to, dayStart = '06:00', dayEnd = '22:00') {
  const match = buildMatcher(data.employees);
  const isMe = (name) => match(name).includes(employee);
  const mine = sortShifts(data.shifts.filter((s) => !isCancelled(s) && s.eventResources.some((r) => isMe(r.userFullName)))
    .concat(busyBlocks(employee, addDays(from, -1), to)));
  const leave = data.holidays.filter((x) => isMe(x.name));
  const slots = [];
  for (let d = from; d < to; d = addDays(d, 1)) {
    if (leave.some((x) => x.startDate <= d && x.endDate >= d)) continue;
    const close = `${d}T${dayEnd}`;
    let cursor = `${d}T${dayStart}`;
    for (const s of mine) {
      if (s.originalShiftEnd <= cursor || s.originalShiftStart >= close) continue;
      if (s.originalShiftStart > cursor) slots.push({ start: cursor, end: s.originalShiftStart });
      cursor = s.originalShiftEnd;
    }
    if (cursor < close) slots.push({ start: cursor, end: close });
  }
  return slots;
}
