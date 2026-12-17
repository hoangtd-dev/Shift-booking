import { addDays, minutes, mondayOf, weekdayOf } from './dates.js';
import { isExternal } from './format.js';
import { distanceKm } from './geo.js';
import { buildMatcher } from './names.js';
import { projectWeek, withoutLeave } from './recurrence.js';
import { isCancelled, isTravel } from './shifts.js';

/* Chi phí broken shift so với paid travel. Logic tính lấy từ https://github.com/hoangtd-dev/BrokenShift:
   - Broken shift: tính theo người theo ngày, mỗi ngày tối đa 1 broken shift: level 1 (1 lần nghỉ không lương) = allowance1,
     level 2 (từ 2 lần trở lên) = allowance2.
   - Paid travel: mỗi chuyến = tiền cố định + số km × đơn giá km (đơn giá theo ngày). */
export const RATES = {
  allowance1: 21.81,
  allowance2: 28.87,
  travelFlat: 10,
  km: [{ from: '2026-09-01', rate: 1.05 }, { from: '2027-03-01', rate: 1.01 }],
};
export const MAX_KM = 7; // chỉ đề nghị thêm paid travel khi 2 địa chỉ cách nhau không quá mức này

const cents = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const kmRate = (date) => (RATES.km.filter((p) => p.from <= date).pop() || RATES.km[0]).rate;
export const allowance = (breaks) => (breaks >= 2 ? RATES.allowance2 : breaks === 1 ? RATES.allowance1 : 0);
export const tripCost = (km, date) => cents(RATES.travelFlat + (km || 0) * kmRate(date));

/* 1 người trong 1 ngày -> các khoảng giữa 2 ca làm liền nhau, và số chuyến travel không nằm giữa 2 ca nào */
function splitDay(shifts, geo) {
  const time = (s) => [minutes(s.originalShiftStart), minutes(s.originalShiftEnd)];
  const sorted = shifts.slice().sort((a, b) => a.originalShiftStart.localeCompare(b.originalShiftStart));
  const blocks = []; // các ca chồng nhau gộp thành 1
  for (const s of sorted.filter((x) => !isTravel(x))) {
    const [start, end] = time(s);
    const last = blocks[blocks.length - 1];
    if (last && start < last.end) {
      if (end > last.end) Object.assign(last, { end, out: s.eventScheduleAddress, endTime: s.originalShiftEnd.slice(11) });
    } else blocks.push({ start, end, in: s.eventScheduleAddress, out: s.eventScheduleAddress, startTime: s.originalShiftStart.slice(11), endTime: s.originalShiftEnd.slice(11) });
  }
  const trips = sorted.filter(isTravel).map(time);
  const used = new Set();
  const gaps = blocks.slice(1).map((next, i) => {
    const prev = blocks[i];
    const mine = trips.map((_, n) => n).filter((n) => !used.has(n) && trips[n][0] <= next.start && trips[n][1] >= prev.end);
    mine.forEach((n) => used.add(n));
    const a = geo(prev.out), b = geo(next.in);
    return { minutes: next.start - prev.end, paid: mine.length > 0, km: a && b ? cents(distanceKm(a, b)) : null, from: prev.out, to: next.in, endTime: prev.endTime, startTime: next.startTime };
  });
  return { gaps, loose: trips.length - used.size };
}

/* Chọn cách rẻ nhất cho 1 ngày: mỗi khoảng là paid travel hoặc broken shift.
   Đổi được: khoảng có nghỉ, biết khoảng cách, và đang có paid travel hoặc cách nhau <= MAX_KM. Còn lại giữ nguyên. */
export function bestPlan(gaps, date) {
  const cost = (paid) => cents(gaps.reduce((sum, g, i) => sum + (paid[i] ? tripCost(g.km, date) : 0), 0)
    + allowance(gaps.filter((g, i) => !paid[i] && g.minutes > 0).length));
  const current = gaps.map((g) => g.paid);
  let best = { paid: current, cost: cost(current) };
  const flexible = gaps.map((g, i) => i).filter((i) => gaps[i].minutes > 0 && gaps[i].km !== null && (gaps[i].paid || gaps[i].km <= MAX_KM));
  for (let mask = 0; mask < 2 ** flexible.length; mask++) {
    const paid = current.slice();
    flexible.forEach((i, bit) => { paid[i] = Boolean(mask & (1 << bit)); });
    const value = cost(paid);
    if (value < best.cost - 0.004) best = { paid, cost: value };
  }
  return { ...best, current: cost(current) };
}

// Ca của mọi ngày trong tháng ("YYYY-MM"), đã trừ nghỉ phép và ca huỷ
function monthShifts(data, month) {
  const out = [];
  for (let monday = mondayOf(`${month}-01`); monday.slice(0, 7) <= month; monday = addDays(monday, 7)) {
    const next = addDays(monday, 7);
    out.push(...withoutLeave(data, projectWeek(data.shifts, monday)).filter((s) => {
      const date = s.originalShiftStart.slice(0, 10);
      return date >= monday && date < next && date.slice(0, 7) === month && !isCancelled(s);
    }));
  }
  return out;
}

/* Báo cáo 1 tháng. geo(address) -> {lat, lng} | null. dismissed: các khoá cảnh báo admin đã tắt.
   actual = đang phải trả; without = nếu không có paid travel; issues = chỗ có thể rẻ hơn (gộp theo thứ + lịch giống nhau). */
export function travelReport(data, month, geo, dismissed = []) {
  const match = buildMatcher(data.employees);
  const days = new Map();
  for (const s of monthShifts(data, month)) {
    const date = s.originalShiftStart.slice(0, 10);
    // người thuê ngoài không tính broken shift / paid travel
    for (const e of new Set(s.eventResources.flatMap((r) => match(r.userFullName)).filter((x) => !isExternal(x)))) {
      const key = `${e.userName}|${date}`;
      if (!days.has(key)) days.set(key, { name: e.userName, employee: e, date, shifts: [] });
      days.get(key).shifts.push(s);
    }
  }

  const total = { broken: 0, level1: 0, level2: 0, brokenCost: 0, trips: 0, km: 0, travelCost: 0, without: 0, unknown: 0 };
  const staff = new Map();
  const issues = new Map();
  for (const day of days.values()) {
    const { gaps, loose } = splitDay(day.shifts, geo);
    const unpaid = gaps.filter((g) => !g.paid && g.minutes > 0).length;
    const covered = gaps.filter((g) => g.paid);
    const mine = staff.get(day.name) || { name: day.name, employee: day.employee, broken: 0, level1: 0, level2: 0, trips: 0, cost: 0 };
    const level = Math.min(unpaid, 2); // 0 = ngày đó không phải broken shift
    const trips = covered.length + loose;
    const travelCost = cents(covered.reduce((sum, g) => sum + tripCost(g.km, day.date), 0) + loose * RATES.travelFlat);
    if (level) {
      total.broken += 1;
      total[`level${level}`] += 1;
      mine.broken += 1;
      mine[`level${level}`] += 1;
    }
    total.brokenCost += allowance(unpaid);
    total.trips += trips;
    total.km += covered.reduce((sum, g) => sum + (g.km || 0), 0);
    total.travelCost += travelCost;
    total.without += allowance(gaps.filter((g) => g.minutes > 0).length);
    total.unknown += gaps.filter((g) => g.km === null).length + loose;
    mine.trips += trips;
    mine.cost = cents(mine.cost + allowance(unpaid) + travelCost);
    if (mine.broken || mine.trips) staff.set(day.name, mine);

    const plan = bestPlan(gaps, day.date);
    const saving = cents(plan.current - plan.cost);
    if (saving <= 0) continue;
    // lịch ngày đó đổi (giờ, địa chỉ, paid travel) thì cảnh báo hiện lại
    const key = [day.name, weekdayOf(day.date), ...gaps.map((g) => `${g.endTime}-${g.startTime}@${g.from}>${g.to}:${g.paid ? 1 : 0}`)].join('|');
    const issue = issues.get(key) || { key, name: day.name, employee: day.employee, weekday: weekdayOf(day.date), dates: [], saving: 0, current: plan.current, best: plan.cost,
      gaps: gaps.map((g, i) => ({ ...g, suggest: plan.paid[i] })) };
    issue.dates.push(day.date);
    issue.saving = cents(issue.saving + saving);
    issues.set(key, issue);
  }

  for (const key of ['brokenCost', 'km', 'travelCost', 'without']) total[key] = cents(total[key]);
  total.actual = cents(total.brokenCost + total.travelCost);
  const all = [...issues.values()].sort((a, b) => b.saving - a.saving);
  const open = all.filter((i) => !dismissed.includes(i.key));
  total.potential = cents(open.reduce((sum, i) => sum + i.saving, 0));
  return { total, issues: open, dismissed: all.filter((i) => dismissed.includes(i.key)), staff: [...staff.values()].sort((a, b) => b.cost - a.cost) };
}
