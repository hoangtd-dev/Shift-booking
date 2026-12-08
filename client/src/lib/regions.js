import { str } from './text.js';
import { buildMatcher } from './names.js';
import { isCancelled } from './shifts.js';

// ---------- Khu vực (theo bang + mã bưu điện trong địa chỉ) ----------
const REGIONS = [
  [2000, 2059, 'Sydney - Nội thành & Inner West'],
  [2060, 2126, 'Sydney - Phía Bắc'],
  [2127, 2162, 'Sydney - Parramatta & lân cận'],
  [2163, 2189, 'Sydney - Tây Nam (Fairfield, Liverpool)'],
  [2190, 2234, 'Sydney - Phía Nam & Bankstown'],
  [2250, 2263, 'NSW - Central Coast'],
  [2280, 2330, 'NSW - Newcastle & Hunter'],
  [2500, 2534, 'NSW - Wollongong & Illawarra'],
  [2555, 2574, 'Sydney - Campbelltown & Camden'],
  [2745, 2786, 'Sydney - Phía Tây (Blacktown, Penrith, Blue Mountains)'],
  [3000, 3210, 'VIC - Melbourne'],
  [4000, 4207, 'QLD - Brisbane'],
  [5000, 5199, 'SA - Adelaide'],
  [6000, 6199, 'WA - Perth'],
];
export const UNKNOWN_REGION = 'Chưa xác định';

export function regionOf(address) {
  const m = str(address).match(/\b(NSW|VIC|QLD|SA|WA|TAS|ACT|NT)\s+(\d{4})\b/i);
  if (!m) return UNKNOWN_REGION;
  const found = REGIONS.find(([a, b]) => +m[2] >= a && +m[2] <= b);
  return found ? found[2] : `${m[1].toUpperCase()} - Vùng khác`;
}

/* Nhân viên xuất hiện ở mọi khu vực họ có ca làm (địa chỉ là nơi làm ca). */
export function groupByRegion(data) {
  const match = buildMatcher(data.employees);
  const counts = new Map(data.employees.map((e) => [e, new Map()]));
  for (const s of data.shifts) {
    if (isCancelled(s)) continue;
    const region = regionOf(s.eventScheduleAddress);
    if (region === UNKNOWN_REGION) continue;
    new Set(s.eventResources.flatMap((r) => match(r.userFullName)))
      .forEach((e) => counts.get(e).set(region, (counts.get(e).get(region) || 0) + 1));
  }
  const groups = new Map();
  for (const [employee, c] of counts) {
    const regions = [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    for (const [name, count] of regions.length ? regions : [[UNKNOWN_REGION, 0]]) {
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push({ employee, count });
    }
  }
  const last = (n) => (n === UNKNOWN_REGION ? 1 : 0);
  return [...groups]
    .sort(([a], [b]) => last(a) - last(b) || a.localeCompare(b, 'vi'))
    .map(([region, people]) => ({
      region,
      people: people.sort((a, b) => a.employee.userName.localeCompare(b.employee.userName, 'vi')),
    }));
}
