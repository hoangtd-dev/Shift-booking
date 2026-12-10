import { addDays, pad, weekdayOf } from './dates.js';

/* Ngày lễ NSW, đối chiếu https://www.nsw.gov.au/about-nsw/public-holidays (2026, 2027).
   Không tính Bank Holiday (không phải public holiday) và ngày lễ địa phương. */
function easterSunday(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return `${year}-${pad(Math.floor(n / 31))}-${pad((n % 31) + 1)}`;
}

// Thứ 2 lần thứ `nth` trong tháng
function monday(year, month, nth) {
  const first = `${year}-${pad(month)}-01`;
  return addDays(first, ((7 - weekdayOf(first)) % 7) + (nth - 1) * 7);
}

// Rơi vào cuối tuần thì nghỉ bù vào ngày làm việc kế tiếp chưa là ngày lễ
function substitute(days, date) {
  if (weekdayOf(date) < 5) return;
  let next = addDays(date, 1);
  while (weekdayOf(next) >= 5 || days.has(next)) next = addDays(next, 1);
  days.set(next, 'Additional public holiday');
}

const cache = new Map();

export function nswHolidays(year) {
  if (cache.has(year)) return cache.get(year);
  const easter = easterSunday(year);
  const days = new Map([
    [`${year}-01-01`, "New Year's Day"],
    [`${year}-01-26`, 'Australia Day'],
    [addDays(easter, -2), 'Good Friday'],
    [addDays(easter, -1), 'Easter Saturday'],
    [easter, 'Easter Sunday'],
    [addDays(easter, 1), 'Easter Monday'],
    [`${year}-04-25`, 'Anzac Day'],
    [monday(year, 6, 2), "King's Birthday"],
    [monday(year, 10, 1), 'Labour Day'],
    [`${year}-12-25`, 'Christmas Day'],
    [`${year}-12-26`, 'Boxing Day'],
  ]);
  substitute(days, `${year}-01-01`);
  substitute(days, `${year}-01-26`);
  substitute(days, `${year}-12-25`);
  substitute(days, `${year}-12-26`);
  if (year === 2026 || year === 2027) substitute(days, `${year}-04-25`); // NSW chỉ công bố cho 2 năm này
  cache.set(year, days);
  return days;
}

export const holidayName = (date) => nswHolidays(Number(date.slice(0, 4))).get(date) || '';
export const isWorkingDay = (date) => weekdayOf(date) < 5 && !holidayName(date);
