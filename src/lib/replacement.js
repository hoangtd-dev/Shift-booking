import { buildMatcher } from './names.js';
import { addDays, minutes, mondayOf, clock, toMinutes } from './dates.js';
import { findAvailable } from './availability.js';
import { sortByDistance } from './geo.js';
import { projectWeek, withoutLeave } from './recurrence.js';
import { checkAward } from './award.js';
import { regionOf, UNKNOWN_REGION } from './regions.js';
import { isCancelled } from './shifts.js';

// Cảnh báo SCHADS phát sinh thêm nếu `employee` nhận ca `added`
function newIssues(data, employee, added, monday) {
  const report = (shifts) => {
    const view = { ...data, shifts };
    const of = (m) => checkAward(view, projectWeek(shifts, m), m).find((r) => r.employee === employee);
    const previous = of(addDays(monday, -7)), current = of(monday), next = of(addDays(monday, 7));
    // tuần trước chỉ cần xét nghỉ giữa ca (Chủ nhật -> Thứ 2)
    const issues = current.issues.concat(previous.issues.filter((i) => i.rule === 'rest' && i.text.startsWith('Chủ nhật')));
    const fortnight = current.total + next.total;
    if (fortnight > 76) {
      issues.push({ rule: 'fortnight', level: 'high', text: `Tổng ${Math.round(fortnight * 10) / 10} giờ trong 2 tuần, quá 76 giờ.` });
    }
    return { issues, total: current.total, fortnight };
  };
  const before = report(data.shifts);
  const after = report(data.shifts.concat(added));
  const known = new Set(before.issues.map((i) => i.text));
  return { issues: after.issues.filter((i) => !known.has(i.text)), total: after.total, fortnight: after.fortnight };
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
  const distanceFrom = (list) => (target ? sortByDistance(list, view, target, geo) : list);

  // không xác định được khu vực của ca thì đành xét tất cả
  const region = areaOf(shift.eventScheduleAddress, geo);
  const local = region === UNKNOWN_REGION ? null : workersIn(data, region, match, geo);

  const options = new Map(); // nhân viên -> các khung giờ nhận được
  for (const t of starts) {
    const start = clock(t), end = clock((t + length) % 1440);
    for (const f of distanceFrom(findAvailable(view, { date, start, end }).free)) {
      if (local && !local.has(f.employee)) continue;
      if (current.has(f.employee) || (gender && (f.employee.gender || 'female') !== gender)) continue;
      if (!options.has(f.employee)) options.set(f.employee, []);
      options.get(f.employee).push({ ...f, start, end, shift: Math.abs(t - toMinutes(original)) });
    }
  }

  const rejected = [];
  const candidates = [];
  for (const [employee, slots] of options) {
    let best = null;
    // thử khung giờ gần giờ gốc trước, dừng khi gặp khung không phát sinh cảnh báo
    for (const slot of slots.sort((a, b) => a.shift - b.shift)) {
      const added = {
        ...shift,
        id: 'suggestion',
        originalShiftStart: `${date}T${slot.start}`,
        originalShiftEnd: `${slot.end <= slot.start ? addDays(date, 1) : date}T${slot.end}`,
        eventResources: [{ userFullName: employee.userName }],
      };
      const check = newIssues(data, employee, added, monday);
      const score = check.issues.reduce((n, i) => n + (i.level === 'high' ? 100 : 1), 0);
      if (!best || score < best.score) best = { ...slot, ...check, score };
      if (!score) break;
    }
    const result = { employee, ...best, otherTimes: slots.length - 1 };
    (best.score >= 100 ? rejected : candidates).push(result);
  }
  const km = (c) => (c.distance ? c.distance.km : Infinity);
  candidates.sort((a, b) => (a.score ? 1 : 0) - (b.score ? 1 : 0) ||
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
