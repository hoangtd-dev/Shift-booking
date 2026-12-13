import { addDays, mondayOf, weekdayOf } from './dates.js';
import { normName, buildMatcher } from './names.js';

// ---------- Gộp (không trùng) ----------
export function mergeEmployees(old, incoming) {
  const list = old.slice();
  let added = 0, updated = 0;
  for (const e of incoming) {
    let i = e.userId == null ? -1 : list.findIndex((x) => x.userId === e.userId);
    if (i < 0) {
      i = list.findIndex((x) => normName(x.userName) === normName(e.userName) &&
        (x.userId == null || e.userId == null));
    }
    if (i < 0) { list.push(e); added++; }
    else { list[i] = { ...list[i], ...e, userId: e.userId == null ? list[i].userId : e.userId }; updated++; }
  }
  return { list, added, updated };
}

function mergeByKey(old, incoming, keyOf) {
  const map = new Map(old.map((x) => [keyOf(x), x]));
  let added = 0, updated = 0;
  for (const x of incoming) {
    if (map.has(keyOf(x))) updated++; else added++;
    map.set(keyOf(x), x);
  }
  return { list: [...map.values()], added, updated };
}
// Nhập lại ca thì giữ trạng thái đổi ca đã đặt
export const mergeShifts = (old, inc) => {
  const swap = new Map(old.filter((s) => s.swap).map((s) => [String(s.id), s.swap]));
  return mergeByKey(old, inc.map((s) => (!s.swap && swap.has(String(s.id)) ? { ...s, swap: swap.get(String(s.id)) } : s)), (s) => String(s.id));
};
export const mergeHolidays = (old, inc) =>
  mergeByKey(old, inc, (h) => `${normName(h.name)}|${h.startDate}|${h.endDate}`);

/* File chứa đúng 2 tuần liền nhau: ca chỉ có ở một trong hai tuần là ca 2 tuần một lần (fortnightly), có ở cả hai là hằng tuần.
   "Cùng ca" = cùng thứ, giờ bắt đầu, giờ kết thúc và địa chỉ. File chỉ có 1 tuần (hoặc nhiều hơn 2) thì không đoán.
   `span`: toàn bộ ca trong file, dùng để biết file có mấy tuần. */
export function detectFrequency(shifts, span = shifts) {
  const week = (s) => mondayOf(s.originalShiftStart.slice(0, 10));
  const weeks = [...new Set(span.map(week))].sort();
  if (weeks.length !== 2 || addDays(weeks[0], 7) !== weeks[1]) return shifts;
  const keyOf = (s) => [weekdayOf(s.originalShiftStart.slice(0, 10)), s.originalShiftStart.slice(11), s.originalShiftEnd.slice(11), normName(s.eventScheduleAddress)].join('|');
  const seen = new Map();
  for (const s of shifts) seen.set(keyOf(s), (seen.get(keyOf(s)) || new Set()).add(week(s)));
  return shifts.map((s) => ({ ...s, frequency: s.frequency || (seen.get(keyOf(s)).size === 2 ? 'weekly' : 'fortnightly') }));
}

/* Nhập ca cho riêng `employee`: THAY TOÀN BỘ ca hiện có của người này bằng ca trong file.
   Ca của người khác giữ nguyên; ca làm chung chỉ gỡ / thêm đúng người này. */
export function importShiftsFor(data, employee, parsed) {
  const match = buildMatcher(data.employees);
  const isMine = (r) => match(r.userFullName).includes(employee);
  const mine = detectFrequency(parsed.records.filter((s) => s.eventResources.some(isMine)), parsed.records);
  const fortnightly = mine.filter((s) => s.frequency === 'fortnightly').length;
  const incoming = new Map(mine.map((s) => [String(s.id), s]));
  const saved = incoming.size;

  const list = [];
  let replaced = 0;
  for (const old of data.shifts) {
    const others = old.eventResources.filter((r) => !isMine(r));
    const hadMe = others.length < old.eventResources.length;
    if (hadMe) replaced++;
    const next = incoming.get(String(old.id));
    if (next) {
      // giữ chu kỳ đã đặt tay; riêng "monthly" thì file 2 tuần không đoán được nên luôn giữ
      if (old.frequency && (!next.frequency || old.frequency === 'monthly')) next.frequency = old.frequency;
      if (old.swap && !next.swap) next.swap = old.swap;
      list.push({ ...next, eventResources: others.concat(next.eventResources.filter(isMine)) });
      incoming.delete(String(old.id));
    } else if (!hadMe) list.push(old);
    else if (others.length) list.push({ ...old, eventResources: others });
  }
  for (const s of incoming.values()) list.push({ ...s, eventResources: s.eventResources.filter(isMine) });
  return { list, saved, replaced, fortnightly };
}
