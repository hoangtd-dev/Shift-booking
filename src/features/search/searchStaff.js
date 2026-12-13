import { findAvailable } from '../../lib/availability.js';
import { findSwaps } from '../../lib/swap.js';
import { addDays, clock, toMinutes } from '../../lib/dates.js';
import { DAYS, genderOf } from '../../lib/format.js';
import { sortByDistance } from '../../lib/geo.js';
import { geo } from '../../lib/sydney.js';

export function endTime(start, hours) {
  const n = Number(hours);
  return start && n > 0 && n <= 24 ? clock((toMinutes(start) + Math.round(n * 60)) % 1440) : '';
}

/* Phần Swap shift, tách riêng với phần trên: ai chỉ rảnh nếu dời các ca possible của họ.
   Ít ca phải dời trước, rồi gần suburb, rồi nhiều ngày làm được hơn. */
export function searchSwaps(view, { week, days, start, end, gender, languages = [], target, match = () => true }) {
  const wanted = (e) => match(e) && (!gender || genderOf(e) === gender)
    && (!languages.length || languages.some((l) => e.languages?.includes(l)));
  const people = new Map(); // nhân viên -> thứ -> các ca cần dời
  for (const day of days) {
    const found = findSwaps(view, { date: addDays(week, day), start, end }).filter((f) => wanted(f.employee));
    for (const f of target ? sortByDistance(found, view, target, geo) : found) {
      if (!people.has(f.employee)) people.set(f.employee, { swaps: new Map(), distance: f.distance || null });
      people.get(f.employee).swaps.set(day, f.moves);
    }
  }
  const results = [...people].map(([employee, p]) => ({
    employee,
    swaps: p.swaps,
    distance: p.distance,
    moves: Math.min(...[...p.swaps.values()].map((m) => m.length)),
  }));
  const km = (r) => (r.distance ? r.distance.km : Infinity);
  results.sort((a, b) => a.moves - b.moves || (target && km(a) !== km(b) ? (km(a) < km(b) ? -1 : 1) : 0) ||
    b.swaps.size - a.swaps.size || a.employee.userName.localeCompare(b.employee.userName, 'vi'));
  return results;
}

/* Sắp xếp: ca gần nhất trước, rồi gần suburb, rồi nhiều ngày rảnh. Ai rảnh ít nhất một trong các thứ đã chọn (và nói ít nhất một trong các ngôn ngữ đã chọn, nếu có chọn); gần nhất đứng trước, rồi nhiều ngày rảnh hơn. */
export function searchStaff(view, { week, days, start, end, gender, languages = [], target, match = () => true }) {
  const people = new Map(); // nhân viên -> các thứ rảnh
  const onLeave = new Map();
  const wanted = (e) => match(e) && (!gender || genderOf(e) === gender)
    && (!languages.length || languages.some((l) => e.languages?.includes(l)));
  for (const day of days) {
    const res = findAvailable(view, { date: addDays(week, day), start, end });
    for (const f of target ? sortByDistance(res.free, view, target, geo) : res.free) {
      if (!wanted(f.employee)) continue;
      if (!people.has(f.employee)) people.set(f.employee, new Map());
      people.get(f.employee).set(day, f);
    }
    for (const e of res.holiday.filter(wanted)) onLeave.set(e, [...(onLeave.get(e) || []), DAYS[day]]);
  }
  const results = [...people].map(([employee, free]) => ({
    employee,
    free,
    gap: Math.min(...[...free.values()].map((f) => f.gap ?? Infinity)), // phút tới ca gần nhất trong các ngày rảnh
    distance: [...free.values()].map((f) => f.distance).filter(Boolean).sort((a, b) => a.km - b.km)[0] || null,
  }));
  const km = (r) => (r.distance ? r.distance.km : Infinity);
  // Ưu tiên người có ca gần khung giờ cần nhất (cùng ngày); người không có ca ngày đó đứng sau
  results.sort((a, b) => (a.gap !== b.gap ? (a.gap < b.gap ? -1 : 1) : 0) ||
    (target && km(a) !== km(b) ? (km(a) < km(b) ? -1 : 1) : 0) ||
    b.free.size - a.free.size || a.employee.userName.localeCompare(b.employee.userName, 'vi'));
  return { results, onLeave: [...onLeave] };
}
