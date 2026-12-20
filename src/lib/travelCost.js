import { addDays, minutes, mondayOf, weekdayOf } from './dates.js';
import { isExternal } from './format.js';
import { distanceKm } from './geo.js';
import { buildMatcher } from './names.js';
import { projectWeek, withoutLeave } from './recurrence.js';
import { isCancelled, isTravel } from './shifts.js';
import { rosterTravel } from './travelImport.js';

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

const cents = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const kmRate = (date) => (RATES.km.filter((p) => p.from <= date).pop() || RATES.km[0]).rate;
export const allowance = (breaks, pay = RATES) => (breaks >= 2 ? pay.allowance2 : breaks === 1 ? pay.allowance1 : 0);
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

// Mỗi SW mỗi ngày trong tháng: các khoảng giữa ca và chuyến travel lẻ (người thuê ngoài không tính)
function monthDays(data, month, geo) {
  const match = buildMatcher(data.employees);
  const days = new Map();
  for (const s of monthShifts(data, month)) {
    const date = s.originalShiftStart.slice(0, 10);
    for (const e of new Set(s.eventResources.flatMap((r) => match(r.userFullName)).filter((x) => !isExternal(x)))) {
      const key = `${e.userName}|${date}`;
      if (!days.has(key)) days.set(key, { name: e.userName, employee: e, date, weekday: weekdayOf(date), shifts: [] });
      days.get(key).shifts.push(s);
    }
  }
  return [...days.values()].map(({ shifts, ...day }) => ({ ...day, ...splitDay(shifts, geo) }));
}

/* Chi phí 1 ngày theo kịch bản: 'none' = không có paid travel, 'current' = đúng như lịch, 'upcoming' = thêm cả travel chờ áp dụng.
   rows: dòng đã duyệt của SW + thứ đó; applied = lịch đã có travel (km của dòng thay km ước tính). */
function dayCost(day, mode, rows, applied) {
  const open = day.gaps.filter((g) => g.minutes > 0);
  if (mode === 'none') return { unpaid: open.length, trips: 0, km: 0, travel: 0 };
  const covered = day.gaps.filter((g) => g.paid);
  let unpaid = open.filter((g) => !g.paid).length;
  let trips = covered.length + day.loose;
  const rowKm = rows.reduce((n, r) => n + r.km, 0);
  let km = applied && rows.length ? (trips ? rowKm : 0) : covered.reduce((n, g) => n + (g.km || 0), 0);
  if (mode === 'upcoming' && !applied && rows.length) {
    const planned = rows.reduce((n, r) => n + r.breaks, 0);
    const extra = Math.min(unpaid, planned); // chỉ thay được những khoảng nghỉ đang có trong lịch
    unpaid -= extra;
    trips += extra;
    km += (rowKm * extra) / planned;
  }
  return { unpaid, trips, km, travel: cents(trips * RATES.travelFlat + km * kmRate(day.date)) };
}

function totalOf(days, mode, byKey, roster, pay) {
  const total = { broken: 0, level1: 0, level2: 0, brokenCost: 0, trips: 0, km: 0, travelCost: 0 };
  for (const day of days) {
    const key = `${day.name}|${day.weekday}`;
    const c = dayCost(day, mode, byKey.get(key) || [], roster.has(key));
    const level = Math.min(c.unpaid, 2); // 0 = ngày đó không phải broken shift
    if (level) { total.broken += 1; total[`level${level}`] += 1; }
    total.brokenCost += allowance(c.unpaid, pay);
    total.trips += c.trips;
    total.km += c.km;
    total.travelCost += c.travel;
  }
  for (const k of ['brokenCost', 'km', 'travelCost']) total[k] = cents(total[k]);
  total.cost = cents(total.brokenCost + total.travelCost);
  return total;
}

export const SCENARIOS = ['none', 'current', 'upcoming'];

/* Báo cáo tháng và năm (12 tháng của năm đó theo lịch hiện tại).
   month / year: { none, current, upcoming }. broken: SW + thứ đang có broken shift chưa có paid travel.
   travel: SW + thứ đang có paid travel trong lịch. upcoming: dòng chờ áp dụng, gap = lịch có khoảng nghỉ để áp dụng không. */
export function travelReport(data, month, geo, imported = [], pay = RATES) {
  const byKey = new Map();
  for (const r of imported.filter((x) => x.status === 'ok')) {
    const key = `${r.name}|${r.day}`;
    byKey.set(key, [...(byKey.get(key) || []), r]);
  }
  const roster = rosterTravel(data);
  const year = Object.fromEntries(SCENARIOS.map((m) => [m, 0]));
  let selected = [];
  for (let m = 1; m <= 12; m++) {
    const id = `${month.slice(0, 4)}-${String(m).padStart(2, '0')}`;
    const days = monthDays(data, id, geo);
    if (id === month) selected = days;
    for (const mode of SCENARIOS) year[mode] = cents(year[mode] + totalOf(days, mode, byKey, roster, pay).cost);
  }

  const broken = new Map(), travel = new Map();
  for (const day of selected) {
    const key = `${day.name}|${day.weekday}`;
    const unpaid = day.gaps.filter((g) => !g.paid && g.minutes > 0).length;
    if (unpaid) {
      const old = broken.get(key);
      broken.set(key, { key, name: day.name, employee: day.employee, day: day.weekday, level: Math.max(old?.level || 0, Math.min(unpaid, 2)) });
    }
    const covered = day.gaps.filter((g) => g.paid);
    const trips = covered.length + day.loose;
    if (trips && !travel.has(key)) {
      const known = covered.every((g) => g.km !== null) && !day.loose;
      travel.set(key, { key, name: day.name, employee: day.employee, day: day.weekday, trips,
        estimate: cents(covered.reduce((n, g) => n + (g.km || 0), 0)), known,
        km: byKey.has(key) ? cents(byKey.get(key).reduce((n, r) => n + r.km, 0)) : null });
    }
  }
  const upcoming = imported.filter((r) => r.status === 'ok' && !roster.has(`${r.name}|${r.day}`))
    .map((r) => ({ ...r, key: r.id, employee: data.employees.find((e) => e.userName === r.name), gap: broken.has(`${r.name}|${r.day}`) }))
    .filter((r) => r.employee && !isExternal(r.employee));

  return {
    month: Object.fromEntries(SCENARIOS.map((m) => [m, totalOf(selected, m, byKey, roster, pay)])),
    year,
    broken: [...broken.values()],
    travel: [...travel.values()],
    upcoming,
  };
}
