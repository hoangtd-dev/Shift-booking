import { memoByWeek } from './memo.js';
import { buildMatcher, normName } from './names.js';
import { addDays, minutes, weekdayOf } from './dates.js';
import { isCancelled, isTravel } from './shifts.js';
import { isExternal } from './format.js';
import { projectWeek, withoutLeave } from './recurrence.js';

// ---------- Cảnh báo theo SCHADS Award (MA000100) ----------
const MEAL_GAP = 60; // phút; nghỉ ngắn hơn hoặc bằng mức này coi là nghỉ giữa ca, không phải broken shift
// Giờ cam kết tối thiểu mỗi fortnight theo loại hợp đồng (casual không có)
export const COMMITTED_HOURS = { 'part-time': 20, 'full-time': 40 };

/* Kiểm tra 1 tuần. `shifts` là kết quả projectWeek(…, monday).
   level: 'high' = có vẻ vi phạm, 'medium' = cần kiểm tra / cần thỏa thuận hoặc trả overtime. */
export function checkAward(data, shifts, monday) {
  shifts = withoutLeave(data, shifts);
  const match = buildMatcher(data.employees);
  const nextMonday = addDays(monday, 7);
  const DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dayName = (t) => DAY[weekdayOf(new Date(t * 60000).toISOString().slice(0, 10))];
  const hours = (m) => `${Math.round(m / 6) / 10} hours`;
  const start = minutes(`${monday}T00:00`), end = minutes(`${nextMonday}T00:00`);

  // chia ca theo người một lần, thay vì mỗi người lại quét toàn bộ ca
  const times = new Map(data.employees.map((e) => [e, []]));
  for (const s of shifts) {
    if (isCancelled(s)) continue;
    const time = [minutes(s.originalShiftStart), minutes(s.originalShiftEnd), normName(s.eventScheduleAddress), isTravel(s)];
    new Set(s.eventResources.flatMap((r) => match(r.userFullName))).forEach((e) => times.get(e).push(time));
  }

  return data.employees.map((employee) => {
    const type = employee.employmentType || 'casual';
    const issues = [];
    const add = (rule, level, text) => issues.push({ rule, level, text });
    const mine = times.get(employee).sort((a, b) => a[0] - b[0] || a[1] - b[1]);

    // gộp ca chồng / cách nhau ngắn thành 1 khoảng (không tính là broken shift).
    // Mỗi khoảng [bắt đầu, kết thúc, số phút làm]: giờ làm chỉ tính thời gian ca, không tính khoảng nghỉ (đoạn chồng tính 1 lần)
    const periods = [];
    for (const [a, b] of mine) {
      const last = periods[periods.length - 1];
      if (last && a < last[1]) {
        if (a >= start && a < end) add('overlap', 'high', `${dayName(a)}: two shifts overlap.`);
        last[2] += Math.max(0, b - last[1]);
        last[1] = Math.max(last[1], b);
      } else if (last && a - last[1] <= MEAL_GAP) {
        last[1] = Math.max(last[1], b);
        last[2] += b - a;
      } else periods.push([a, b, b - a]);
    }
    // các khoảng bắt đầu cùng ngày là một ca (nhiều khoảng = broken shift)
    const days = [];
    for (const p of periods) {
      const key = Math.floor(p[0] / 1440);
      const last = days[days.length - 1];
      if (last && last.key === key) last.parts.push(p);
      else days.push({ key, parts: [p] });
    }

    /* Ca tối thiểu 2 giờ, xét theo chuỗi ca liền sát nhau (không có khoảng trống nào):
       cả chuỗi dưới 2 giờ -> vi phạm; chuỗi đủ 2 giờ nhưng có ca lẻ dưới 2 giờ -> chỉ cảnh báo.
       Ca lẻ liền sát một ca cùng địa chỉ thì coi như cùng một lần đến: không cảnh báo.
       Travel paid không phải ca làm: không tự bị cảnh báo, nhưng vẫn tính vào thời lượng chuỗi. */
    const sameVisit = ([a, b, address], i) => address && mine.some(([c, d, other], j) => j !== i && other === address && c <= b && d >= a);
    const blocks = [];
    mine.forEach((shift, i) => {
      const [a, b] = shift;
      const travel = shift[3];
      const short = travel || sameVisit(shift, i) ? Infinity : b - a;
      const last = blocks[blocks.length - 1];
      if (last && a <= last[1]) {
        last[1] = Math.max(last[1], b);
        last[2] = Math.min(last[2], short);
        last[3] ||= !travel;
      } else blocks.push([a, b, short, !travel]); // [bắt đầu, kết thúc, ca ngắn nhất cần lưu ý trong chuỗi, có ca làm]
    });
    for (const [a, b, shortest, hasWork] of blocks) {
      if (!hasWork || a < start || a >= end) continue;
      if (b - a < 120) add('minimum', 'high', `${dayName(a)}: only ${hours(b - a)} of work in a row, under the 2 hour minimum.`);
      else if (shortest < 120) add('minimum', 'medium', `${dayName(a)}: a shift of ${hours(shortest)}, covered by a back-to-back shift.`);
    }

    let total = 0, broken = 0, worked = new Set();
    days.forEach((d, i) => {
      const first = d.parts[0][0], last = d.parts[d.parts.length - 1][1];
      if (first < start || first >= end) return;
      const name = dayName(first);
      const work = d.parts.reduce((n, p) => n + p[2], 0);
      total += work;
      for (const [a, b] of d.parts) {
        for (let t = Math.floor(a / 1440); t <= Math.floor((b - 1) / 1440); t++) worked.add(t);
      }
      if (work > 600) {
        add('daily', 'high', `${name}: ${hours(work)} worked, over 10 hours/day (overtime).`);
      }
      if (d.parts.length > 1 && !isExternal(employee)) { // quy tắc broken shift không áp dụng cho người thuê ngoài
        broken++;
        if (last - first > 720) add('span', 'high', `${name}: broken shift spans ${hours(last - first)}, over 12 hours (the excess is paid double).`);
        if (d.parts.length > 3) add('breaks', 'high', `${name}: broken shift has ${d.parts.length - 1} breaks, the maximum is 2.`);
        else if (d.parts.length === 3) add('breaks', 'medium', `${name}: broken shift has 2 breaks, the employee must agree.`);
      }
      const next = days[i + 1];
      if (next) {
        const rest = next.parts[0][0] - last;
        if (rest < 600) {
          add('rest', rest < 480 ? 'high' : 'medium', `${name} → ${dayName(next.parts[0][0])}: only ${hours(rest)} rest between shifts ` +
            (rest < 480 ? '(minimum 10 hours).' : '(minimum 10 hours; 8 only by agreement).'));
        }
      }
    });

    if (broken >= 3) add('brokenMany', 'medium', `${broken} broken shift days in the week.`);
    const daysOff = 7 - [...worked].filter((t) => t * 1440 >= start && t * 1440 < end).length;
    if (type !== 'casual' && daysOff < 2) {
      add('daysOff', 'medium', `Only ${daysOff} full day(s) off in the week (2 needed, or 4 per fortnight).`);
    }
    issues.sort((a, b) => (a.level === b.level ? 0 : a.level === 'high' ? -1 : 1));
    return { employee, total: total / 60, broken, issues };
  });
}

/* Giờ cam kết xét theo fortnight (tuần `monday` và tuần kế): trả về cảnh báo nếu xếp thiếu, ngược lại null.
   Người thuê ngoài không áp dụng; có nghỉ phép trong 2 tuần đó thì bỏ qua vì giờ nghỉ cũng được tính. */
function committedIssue(data, employee, monday, total) {
  const committed = isExternal(employee) ? 0 : COMMITTED_HOURS[employee.employmentType || 'casual'];
  if (!committed || total >= committed) return null;
  const end = addDays(monday, 13);
  const match = buildMatcher(data.employees);
  if (data.holidays.some((x) => x.startDate <= end && x.endDate >= monday && match(x.name).includes(employee))) return null;
  return { rule: 'committed', level: 'medium', text: `${Math.round(total * 10) / 10} hours rostered in the fortnight, under the ${committed} committed hours.` };
}

/* Cảnh báo + tổng giờ 1 tuần và 2 tuần (tuần chọn + tuần kế tiếp) cho từng nhân viên. */
export const awardReport = memoByWeek((data, monday) => {
  const next = addDays(monday, 7);
  const second = new Map(checkAward(data, projectWeek(data.shifts, next), next).map((r) => [r.employee, r.total]));
  return checkAward(data, projectWeek(data.shifts, monday), monday).map((r) => {
    const fortnight = r.total + second.get(r.employee);
    const issues = r.issues.slice();
    // 38 giờ/tuần HOẶC 76 giờ/fortnight: chỉ vi phạm khi cả fortnight vượt 76
    if (fortnight > 76) {
      issues.unshift({ rule: 'hours', level: 'high', text: `${Math.round(fortnight * 10) / 10} hours in the fortnight, over 76 hours (overtime).` });
    }
    const short = committedIssue(data, r.employee, monday, fortnight);
    if (short) issues.push(short);
    return { ...r, fortnight, issues };
  });
});

// Các mục đang kiểm tra: [mã, mô tả]. Không truyền type thì mô tả chung cho mọi hợp đồng.
export function checkRules(type) {
  return [
    ['hours', 'No more than 38 hours per week or 76 hours per fortnight'],
    ['committed', !type ? `Committed hours per fortnight: at least ${COMMITTED_HOURS['part-time']} for part-time, at least ${COMMITTED_HOURS['full-time']} for full-time`
      : COMMITTED_HOURS[type] ? `Committed hours per fortnight: at least ${COMMITTED_HOURS[type]}` : 'Committed hours (not for casual)'],
    ['daily', 'No more than 10 hours per day'],
    ['rest', 'At least 10 hours rest between shifts'],
    ['daysOff', 'At least 2 days off per week'],
    ['span', 'Broken shift spans no more than 12 hours'],
    ['breaks', 'Broken shift has at most 1 break (2 by agreement)'],
    ['brokenMany', 'Fewer than 3 broken shift days per week'],
    ['minimum', 'Each work period is at least 2 hours'],
    ['overlap', 'No overlapping shifts'],
  ];
}

/* Checklist SCHADS cho 1 nhân viên trong 2 tuần. listFor(thứ 2) trả về các ca có ngày thật của tuần đó. */
export function checklist(data, employee, monday, listFor) {
  const one = { ...data, employees: data.employees };
  const results = [monday, addDays(monday, 7)].map((m) =>
    checkAward(one, listFor(m), m).find((r) => r.employee === employee));
  const type = employee.employmentType || 'casual';
  const fortnight = results[0].total + results[1].total;
  const rules = checkRules(type);
  const items = rules.map(([rule, label]) => {
    const issues = results.flatMap((r, i) => r.issues.filter((x) => x.rule === rule)
      .map((x) => ({ level: x.level, text: `Week ${i + 1} · ${x.text}` })));
    if (rule === 'hours' && fortnight > 76) {
      issues.push({ level: 'high', text: `${Math.round(fortnight * 10) / 10} hours in the fortnight.` });
    }
    const short = rule === 'committed' && committedIssue(data, employee, monday, fortnight);
    if (short) issues.push(short);
    const outside = isExternal(employee) && ['committed', 'span', 'breaks', 'brokenMany'].includes(rule);
    let status = issues.some((x) => x.level === 'high') ? 'fail' : issues.length ? 'warn' : 'pass';
    if ((rule === 'daysOff' && type === 'casual') || (rule === 'committed' && !COMMITTED_HOURS[type])) status = 'skip';
    if (outside) status = 'skip';
    return { rule, label, status, issues, reason: outside ? 'External staff' : 'Casual staff' };
  });
  return { weeks: results.map((r) => r.total), broken: results.map((r) => r.broken), fortnight, items };
}
