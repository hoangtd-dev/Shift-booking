import { str } from './text.js';
import { addDays } from './dates.js';

// Màu đã kiểm tra bằng validator của dataviz trên nền trắng
export const TASKS = [
  { id: 'standard', label: 'Standard', points: 1, color: '#2a78d6' },
  { id: 'staffing', label: 'Staffing', points: 1.5, color: '#1baf7a' },
  { id: 'leave', label: 'Leave', points: 2, color: '#eda100' },
];
export const DEFAULT_CAPACITY = 20; // điểm / người / ngày
const LIGHT_RATIO = 0.6;

const count = (v) => Math.max(0, Math.floor(Number(v) || 0));
export const pointsOf = (log) => TASKS.reduce((n, t) => n + count(log[t.id]) * t.points, 0);
export const emailsOf = (log) => TASKS.reduce((n, t) => n + count(log[t.id]), 0);

export const parseMembers = (list) => list.filter((m) => m && str(m.id) && str(m.name))
  .map((m) => ({ id: str(m.id), name: str(m.name) }));

export const parseLogs = (list) => list.filter((l) => l && str(l.id) && str(l.memberId) && /^\d{4}-\d{2}-\d{2}$/.test(str(l.date)))
  .map((l) => ({ id: str(l.id), memberId: str(l.memberId), date: str(l.date), ...Object.fromEntries(TASKS.map((t) => [t.id, count(l[t.id])])) }));

// Cùng người, cùng ngày thì cộng dồn vào một dòng
export function addLog(logs, entry) {
  const old = logs.find((l) => l.memberId === entry.memberId && l.date === entry.date);
  if (!old) return [...logs, entry];
  const sum = Object.fromEntries(TASKS.map((t) => [t.id, count(old[t.id]) + count(entry[t.id])]));
  return logs.map((l) => (l === old ? { ...old, ...sum } : l));
}

const total = (logs) => ({
  ...Object.fromEntries(TASKS.map((t) => [t.id, logs.reduce((n, l) => n + count(l[t.id]), 0)])),
  emails: logs.reduce((n, l) => n + emailsOf(l), 0),
  points: logs.reduce((n, l) => n + pointsOf(l), 0),
});

/* Đánh giá theo điểm trung bình mỗi ngày CÓ NHẬP số liệu, so với định mức. */
export function summarise(members, logs, from, to, capacity) {
  const inRange = logs.filter((l) => l.date >= from && l.date <= to);
  const people = members.map((member) => {
    const mine = inRange.filter((l) => l.memberId === member.id);
    const sums = total(mine);
    const days = new Set(mine.map((l) => l.date)).size;
    const average = days ? sums.points / days : 0;
    const status = !days ? 'none' : average > capacity ? 'over' : average < capacity * LIGHT_RATIO ? 'light' : 'normal';
    return { member, ...sums, days, average, status, overDays: mine.filter((l) => pointsOf(l) > capacity).length };
  }).sort((a, b) => b.average - a.average || a.member.name.localeCompare(b.member.name));

  const daily = [];
  for (let date = from; date <= to && daily.length < 62; date = addDays(date, 1)) {
    daily.push({ date, ...total(inRange.filter((l) => l.date === date)) });
  }
  return { people, daily, totals: total(inRange), logs: inRange };
}
