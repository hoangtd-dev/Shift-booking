import { buildMatcher } from './names.js';
import { addDays, minutes, mondayOf, clock, toMinutes } from './dates.js';
import { findAvailable } from './availability.js';
import { isExternal } from './format.js';
import { sortByDistance } from './geo.js';
import { projectWeek, withoutLeave } from './recurrence.js';
import { checkAward } from './award.js';
import { regionOf, UNKNOWN_REGION } from './regions.js';
import { isCancelled } from './shifts.js';

/* Lập chỉ mục một lần: nhân viên -> ca và kỳ nghỉ của riêng người đó. */
function indexByEmployee(data, match) {
  const index = new Map(data.employees.map((e) => [e, { employees: [e], shifts: [], holidays: [] }]));
  const add = (names, key, item) =>
    new Set(names.flatMap((n) => match(n))).forEach((e) => index.get(e)[key].push(item));
  data.shifts.forEach((s) => add(s.eventResources.map((r) => r.userFullName), 'shifts', s));
  data.holidays.forEach((h) => add([h.name], 'holidays', h));
  return index;
}

// Gộp dữ liệu riêng của một nhóm người (ca làm chung chỉ lấy một lần)
const subset = (index, people) => ({
  employees: people,
  shifts: [...new Set(people.flatMap((e) => index.get(e).shifts))],
  holidays: [...new Set(people.flatMap((e) => index.get(e).holidays))],
});

// SCHADS warnings phát sinh thêm nếu `employee` nhận ca `added`
function issueChecker(own, monday) {
  const report = (shifts) => {
    const view = { ...own, shifts };
    const of = (m) => checkAward(view, projectWeek(shifts, m), m)[0];
    const previous = of(addDays(monday, -7)), current = of(monday), next = of(addDays(monday, 7));
    // tuần trước chỉ cần xét nghỉ giữa ca (Chủ nhật -> Thứ 2)
    const issues = current.issues.concat(previous.issues.filter((i) => i.rule === 'rest' && i.text.startsWith('Sunday')));
    const fortnight = current.total + next.total;
    if (fortnight > 76) {
      issues.push({ rule: 'fortnight', level: 'high', text: `${Math.round(fortnight * 10) / 10} hours in the fortnight, over 76 hours.` });
    }
    return { issues, total: current.total, fortnight };
  };
  const known = new Set(report(own.shifts).issues.map((i) => i.text));
  return (added) => {
    const after = report(own.shifts.concat(added));
    return { issues: after.issues.filter((i) => !known.has(i.text)), total: after.total, fortnight: after.fortnight };
  };
}

// Khu vực của địa chỉ; địa chỉ chỉ ghi tên suburb thì tra thêm bang + mã bưu điện
function areaOf(address, geo) {
  const region = regionOf(address);
  const p = region === UNKNOWN_REGION && geo ? geo(address) : null;
  return p ? regionOf(`${p.state} ${p.postcode}`) : region;
}

/* Chỉ xét người có ca (không bị hủy) trong khu vực này */
function workersIn(data, region, match, geo) {
  return new Set(data.shifts
    .filter((s) => !isCancelled(s) && areaOf(s.eventScheduleAddress, geo) === region)
    .flatMap((s) => s.eventResources.flatMap((r) => match(r.userFullName))));
}

/* shift: ca có ngày thật trong tuần cần thay. window: {from, to} nếu khách cho đổi giờ.
   Người phải làm thêm việc vi phạm (mức high) bị loại; mức medium vẫn hiện kèm ghi chú. */
export function suggestReplacements(data, shift, { window: range, gender, geo }) {
  const date = shift.originalShiftStart.slice(0, 10);
  const monday = mondayOf(date);
  const original = shift.originalShiftStart.slice(11);
  const length = minutes(shift.originalShiftEnd) - minutes(shift.originalShiftStart);
  const starts = [];
  if (range) {
    for (let t = toMinutes(range.from); t + length <= toMinutes(range.to); t += 30) starts.push(t);
  } else starts.push(toMinutes(original));

  const match = buildMatcher(data.employees);
  const current = new Set(shift.eventResources.flatMap((r) => match(r.userFullName)));
  const view = { ...data, shifts: withoutLeave(data, projectWeek(data.shifts, monday)) };
  const target = geo ? geo(shift.eventScheduleAddress) : null;
  const distanceFrom = (list) => (target ? sortByDistance(list, poolView, target, geo) : list);

  // không xác định được khu vực của ca thì đành xét tất cả
  const region = areaOf(shift.eventScheduleAddress, geo);
  const local = region === UNKNOWN_REGION ? null : workersIn(data, region, match, geo);

  // lọc người trước (khu vực, giới tính, không phải người đang làm) rồi mới xét lịch
  const pool = data.employees.filter((e) => (!local || local.has(e)) && !current.has(e) &&
    (!gender || (e.gender || 'female') === gender));
  const index = indexByEmployee(data, match);
  const poolData = subset(index, pool);
  const poolView = { ...poolData, shifts: withoutLeave(data, projectWeek(poolData.shifts, monday)) };

  const options = new Map(); // nhân viên -> các khung giờ nhận được
  for (const t of starts) {
    const start = clock(t), end = clock((t + length) % 1440);
    for (const f of distanceFrom(findAvailable(poolView, { date, start, end }).free)) {
      if (!options.has(f.employee)) options.set(f.employee, []);
      options.get(f.employee).push({ ...f, start, end, shift: Math.abs(t - toMinutes(original)) });
    }
  }

  const rejected = [];
  const candidates = [];
  for (const [employee, slots] of options) {
    let best = null;
    const check = issueChecker(index.get(employee), monday);
    // thử khung giờ gần giờ gốc trước, dừng khi gặp khung không phát sinh cảnh báo
    for (const slot of slots.sort((a, b) => a.shift - b.shift)) {
      const added = {
        ...shift,
        id: 'suggestion',
        originalShiftStart: `${date}T${slot.start}`,
        originalShiftEnd: `${slot.end <= slot.start ? addDays(date, 1) : date}T${slot.end}`,
        eventResources: [{ userFullName: employee.userName }],
      };
      const found = check(added);
      const score = found.issues.reduce((n, i) => n + (i.level === 'high' ? 100 : 1), 0);
      if (!best || score < best.score) best = { ...slot, ...found, score };
      if (!score) break;
    }
    const result = { employee, ...best, otherTimes: slots.length - 1 };
    (best.score >= 100 ? rejected : candidates).push(result);
  }
  const km = (c) => (c.distance ? c.distance.km : Infinity);
  candidates.sort((a, b) => isExternal(a.employee) - isExternal(b.employee) || (a.score ? 1 : 0) - (b.score ? 1 : 0) ||
    (km(a) < km(b) ? -1 : km(a) > km(b) ? 1 : 0) || a.total - b.total);

  // khoảng cách của người đang làm, để so sánh
  const others = { ...view, shifts: view.shifts.filter((s) => s.originalShiftStart !== shift.originalShiftStart) };
  const now = target ? sortByDistance([...current].map((employee) => ({
    employee,
    nearest: others.shifts.find((s) => s.originalShiftStart.slice(0, 10) === date &&
      s.eventResources.some((r) => match(r.userFullName).includes(employee))) || null,
  })), others, target, geo) : [];
  return { candidates, rejected, current: now, region: local ? region : null };
}
