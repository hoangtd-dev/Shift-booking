import { addDays, minutes } from './dates.js';
import { findAvailable, freeSlots } from './availability.js';

/* Đổi ca (swap shift). Mỗi ca có 2 trạng thái: possible / impossible (mặc định impossible).
   Nhân viên đang bận vì các ca possible vẫn nhận được việc mới nếu dời các ca đó sang giờ khác
   cùng ngày, trong khung làm việc 06:00-18:00, mà không đụng ca khác / giờ bận / giờ cần tìm. */
export const WORK_START = '06:00';
export const WORK_END = '18:00';
export const SWAP_OPTIONS = [['impossible', 'Impossible'], ['possible', 'Possible']];

export const swapOf = (s) => (s.swap === 'possible' ? 'possible' : 'impossible');
// Chỉ ca possible, của đúng 1 người (ca chung dời thì ảnh hưởng người khác), không qua đêm mới dời được
export const canSwap = (s) => swapOf(s) === 'possible' && (s.eventResources || []).length === 1
  && s.originalShiftStart?.slice(0, 10) === s.originalShiftEnd?.slice(0, 10);

const toDateTime = (m) => new Date(m * 60000).toISOString().slice(0, 16);

// Cắt khoảng [from, to] ra khỏi các khoảng rảnh (chuỗi ngày giờ so sánh được theo thứ tự chữ)
function without(slots, from, to) {
  return slots.flatMap((s) => [
    ...(s.start < from ? [{ start: s.start, end: s.end < from ? s.end : from }] : []),
    ...(s.end > to ? [{ start: s.start > to ? s.start : to, end: s.end }] : []),
  ]).filter((s) => s.start < s.end);
}

/* Xếp các ca vào các khoảng rảnh (phút). Mỗi ca đặt sát giờ cũ nhất có thể; thử lần lượt (quay lui).
   Trả về mảng { start, end } theo đúng thứ tự `items`, hoặc null nếu không xếp được. */
function place(items, slots) {
  const order = items.map((_, i) => i).sort((a, b) => items[b].len - items[a].len);
  const result = new Array(items.length);
  const go = (k, free) => {
    if (k === order.length) return true;
    const i = order[k];
    const { len, from } = items[i];
    const options = free.map(([s, e], j) => ({ j, s, e, pos: Math.min(Math.max(from, s), e - len) }))
      .filter((o) => o.e - o.s >= len).sort((a, b) => Math.abs(a.pos - from) - Math.abs(b.pos - from));
    for (const o of options) {
      const next = free.filter((_, j) => j !== o.j).concat([[o.s, o.pos], [o.pos + len, o.e]].filter(([s, e]) => e > s));
      result[i] = { start: o.pos, end: o.pos + len };
      if (go(k + 1, next)) return true;
    }
    return false;
  };
  return go(0, slots.map((s) => [minutes(s.start), minutes(s.end)])) ? result : null;
}

/* Nhân viên chỉ rảnh nếu dời các ca possible: [{ employee, moves: [{ shift, start, end }] }].
   Không gồm người đã hoàn toàn rảnh (đã có ở phần Find available), người nghỉ phép, hay bị chặn bởi
   ca impossible / giờ bận riêng. */
export function findSwaps(view, { date, start, end }) {
  const overnight = end <= start;
  const from = `${date}T${start}`;
  const to = `${overnight ? addDays(date, 1) : date}T${end}`;
  const out = [];
  for (const { employee, shifts: clash } of findAvailable(view, { date, start, end }).busy) {
    if (!clash.every(canSwap)) continue;
    const rest = { ...view, shifts: view.shifts.filter((s) => !clash.includes(s)) };
    const moves = [];
    let ok = true;
    for (const d of new Set(clash.map((s) => s.originalShiftStart.slice(0, 10)))) {
      const mine = clash.filter((s) => s.originalShiftStart.startsWith(d));
      const slots = without(freeSlots(rest, employee, d, addDays(d, 1), WORK_START, WORK_END), from, to);
      const fit = place(mine.map((s) => ({ len: minutes(s.originalShiftEnd) - minutes(s.originalShiftStart), from: minutes(s.originalShiftStart) })), slots);
      if (!fit) { ok = false; break; }
      mine.forEach((shift, i) => moves.push({ shift, start: toDateTime(fit[i].start), end: toDateTime(fit[i].end) }));
    }
    if (ok) out.push({ employee, moves });
  }
  return out;
}
