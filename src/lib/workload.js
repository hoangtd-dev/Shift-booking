import { str } from './text.js';
import { addDays } from './dates.js';
import { isWorkingDay } from './nswHolidays.js';

// Màu đã kiểm tra bằng validator của dataviz trên nền trắng
export const TASKS = [
  { id: 'standard', label: 'Standard', points: 1, color: '#2a78d6' },
  { id: 'staffing', label: 'Staffing', points: 1.5, color: '#1baf7a' },
  { id: 'leave', label: 'Leave', points: 2, color: '#eda100' },
];
export const DEFAULT_CAPACITY = 20; // điểm / người / ngày
const LIGHT_RATIO = 0.6;

export const leaveKey = (h) => `${h.name}|${h.startDate}|${h.endDate}`;
const count = (v) => Math.max(0, Math.floor(Number(v) || 0));
// Leave task chỉ tính theo kỳ nghỉ đã gắn
export const taskCount = (log, id) => (id === 'leave' ? (log.leaveLinks || []).length : count(log[id]));
export const pointsOf = (log) => TASKS.reduce((n, t) => n + taskCount(log, t.id) * t.points, 0);
export const emailsOf = (log) => TASKS.reduce((n, t) => n + taskCount(log, t.id), 0);

export const parseMembers = (list) => list.filter((m) => m && str(m.id) && str(m.name))
  .map((m) => ({
    id: str(m.id),
    name: str(m.name),
    ...(Array.isArray(m.daysOff) && { daysOff: m.daysOff.filter((d) => d?.from && d?.to).map((d) => ({ from: str(d.from), to: str(d.to) })) }),
  }));

export const isDayOff = (member, date) => (member.daysOff || []).some((d) => d.from <= date && d.to >= date);

export const parseLogs = (list) => list.filter((l) => l && str(l.id) && str(l.memberId) && /^\d{4}-\d{2}-\d{2}$/.test(str(l.date)))
  .map((l) => ({ id: str(l.id), memberId: str(l.memberId), date: str(l.date), ...Object.fromEntries(TASKS.map((t) => [t.id, count(l[t.id])])),
    // giữ bản chụp kỳ nghỉ: tab Leave tự xóa kỳ nghỉ đã qua
    ...(Array.isArray(l.leaveLinks) && { leaveLinks: l.leaveLinks.filter((h) => h?.name && h.startDate && h.endDate)
      .map((h) => ({ name: str(h.name), startDate: str(h.startDate), endDate: str(h.endDate) })) }) }));

// Cùng người, cùng ngày thì cộng dồn vào một dòng
export function addLog(logs, entry) {
  const old = logs.find((l) => l.memberId === entry.memberId && l.date === entry.date);
  if (!old) return [...logs, entry];
  const sum = Object.fromEntries(TASKS.map((t) => [t.id, count(old[t.id]) + count(entry[t.id])]));
  const leaveLinks = [...(old.leaveLinks || []), ...(entry.leaveLinks || [])];
  return logs.map((l) => (l === old ? { ...old, ...sum, leaveLinks } : l));
}

const total = (logs) => ({
  ...Object.fromEntries(TASKS.map((t) => [t.id, logs.reduce((n, l) => n + taskCount(l, t.id), 0)])),
  emails: logs.reduce((n, l) => n + emailsOf(l), 0),
  points: logs.reduce((n, l) => n + pointsOf(l), 0),
});

/* Chỉ tính ngày làm việc: thứ 2 - 6, trừ lễ NSW và ngày nghỉ của từng người.
   Trung bình = điểm / số ngày làm việc đã qua (ngày chưa nhập tính là 0).
   Hôm nay chỉ tính khi đã có số liệu; ngày tương lai không tính. */
export function summarise(members, logs, from, to, capacity, today) {
  const dates = [];
  for (let date = from; date <= to && dates.length < 366; date = addDays(date, 1)) {
    if (isWorkingDay(date)) dates.push(date);
  }
  const inRange = logs.filter((l) => l.date >= from && l.date <= to);
  const byId = new Map(members.map((m) => [m.id, m]));
  const working = new Set(dates);
  const counted = inRange.filter((l) => working.has(l.date) && byId.has(l.memberId) && !isDayOff(byId.get(l.memberId), l.date));

  const people = members.map((member) => {
    const mine = counted.filter((l) => l.memberId === member.id);
    const logged = new Set(mine.map((l) => l.date));
    const days = dates.filter((d) => !isDayOff(member, d) && (d < today || logged.has(d))).length;
    const sums = total(mine);
    const average = days ? sums.points / days : 0;
    const status = !mine.length ? 'none' : average > capacity ? 'over' : average < capacity * LIGHT_RATIO ? 'light' : 'normal';
    return {
      member, ...sums, days, average, status,
      daysOff: dates.filter((d) => isDayOff(member, d)).length,
      overDays: mine.filter((l) => pointsOf(l) > capacity).length,
    };
  }).sort((a, b) => b.average - a.average || a.member.name.localeCompare(b.member.name));

  const daily = dates.slice(0, 62).map((date) => ({ date, ...total(counted.filter((l) => l.date === date)) }));
  return { people, daily, totals: total(counted), logs: inRange, counted: new Set(counted), workingDays: dates.length };
}
