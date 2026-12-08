import { addDays, mondayOf } from '../../lib/dates.js';
import { fmtDate } from '../../lib/format.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Tuần / tháng chứa ngày `date`
export function periodRange(mode, date) {
  if (mode === 'week') return [mondayOf(date), addDays(mondayOf(date), 6)];
  const first = `${date.slice(0, 7)}-01`;
  return [first, addDays(`${addDays(first, 31).slice(0, 7)}-01`, -1)];
}

// Ngày bất kỳ thuộc tuần / tháng trước (-1) hoặc sau (+1)
export function shiftPeriod(mode, date, step) {
  const [from, to] = periodRange(mode, date);
  return step < 0 ? addDays(from, -1) : addDays(to, 1);
}

export function periodLabel(mode, date) {
  const [from, to] = periodRange(mode, date);
  return mode === 'week' ? `${fmtDate(from)} - ${fmtDate(to)}` : `${MONTHS[Number(from.slice(5, 7)) - 1]} ${from.slice(0, 4)}`;
}
