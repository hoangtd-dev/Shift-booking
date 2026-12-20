import { weekdayOf } from './dates.js';
import { isExternal } from './format.js';
import { buildMatcher } from './names.js';
import { isCancelled, isTravel } from './shifts.js';

/* Paid travel dự kiến, chuyển từ app BrokenShift (file "Export data (JSON)"). Không thêm vào lịch.
   File là danh sách { breaks, day, employee, km }: mảng JSON, hoặc { rows: [...] } như file export.
   Mỗi dòng: { id, name, day (0 = thứ 2), km, breaks (số chuyến, 1 | 2), status: 'ok' | 'pending', reason, batch }.
   'pending' = dòng trùng, chờ admin duyệt. Dòng 'ok' chờ áp dụng; khi lịch đã có Travel paid cho SW + thứ đó thì coi như
   đã áp dụng (không còn trong danh sách chờ, chỉ dùng km của nó để tính tiền). */
const keyOf = (r) => `${r.name}|${r.day}`;

// Các (tên|thứ) đang có ca Travel paid trong lịch; starts = các giờ bắt đầu khác nhau (số chuyến trong ngày)
export function rosterTravel(data) {
  const match = buildMatcher(data.employees);
  const days = new Map();
  for (const s of data.shifts) {
    if (!isTravel(s) || isCancelled(s)) continue;
    const day = weekdayOf(s.originalShiftStart.slice(0, 10));
    for (const e of new Set(s.eventResources.flatMap((r) => match(r.userFullName)))) {
      const key = `${e.userName}|${day}`;
      if (!days.has(key)) days.set(key, { employee: e, day, starts: new Set() });
      days.get(key).starts.add(s.originalShiftStart.slice(11));
    }
  }
  return days;
}

export function readBrokenShift(data, text, existing = [], batch = Date.now()) {
  let payload;
  try { payload = JSON.parse(text); } catch { throw new Error('The file is not valid JSON.'); }
  const list = Array.isArray(payload) ? payload : payload?.rows;
  if (!Array.isArray(list)) throw new Error('Expected a list of paid travel rows: breaks, day, employee, km.');

  const match = buildMatcher(data.employees);
  const unmatched = new Set(), external = new Set();
  const incoming = [];
  let same = 0, invalid = 0;
  const identical = (a, b) => keyOf(a) === keyOf(b) && a.km === b.km && a.breaks === b.breaks;
  for (const [i, raw] of list.entries()) {
    const name = String(raw?.employee || '').trim();
    const km = Number(raw?.km), day = String(raw?.day ?? '').trim() ? Number(raw.day) : NaN;
    if (!name || !(km >= 0) || !Number.isInteger(day) || day < 0 || day > 6) { invalid++; continue; }
    const found = match(name);
    if (found.length !== 1) { unmatched.add(name); continue; }
    if (isExternal(found[0])) { external.add(found[0].userName); continue; }
    const row = { id: `${batch}-${i}`, name: found[0].userName, day, km, breaks: Number(raw.breaks) === 2 ? 2 : 1, batch };
    if (existing.some((x) => identical(x, row))) same++; else incoming.push(row);
  }

  // File không có giờ, nên "khớp" với travel đang có = đúng SW, đúng thứ và đúng số chuyến
  const roster = rosterTravel(data);
  const count = incoming.reduce((m, r) => m.set(keyOf(r), (m.get(keyOf(r)) || 0) + 1), new Map());
  const rows = incoming.map((r) => {
    const current = roster.get(keyOf(r));
    const trips = current && Math.min(current.starts.size, 2);
    const reasons = [
      current && trips !== r.breaks && count.get(keyOf(r)) === 1 && `file has ${r.breaks} trip(s), schedule has ${current.starts.size}`,
      existing.some((x) => keyOf(x) === keyOf(r)) && 'already imported with different values',
      count.get(keyOf(r)) > 1 && 'more than one row in this file',
    ].filter(Boolean);
    return reasons.length ? { ...r, status: 'pending', reason: reasons.join(', ') } : { ...r, status: 'ok' };
  });
  const pending = rows.filter((r) => r.status === 'pending').length;
  const matched = rows.filter((r) => r.status === 'ok' && roster.has(keyOf(r))).length; // km được áp dụng ngay
  return { rows: existing.concat(rows), matched, added: rows.length - pending - matched, pending, same, invalid, unmatched: [...unmatched].sort(), external: [...external].sort() };
}

// Duyệt 1 dòng: nó thay các dòng cùng SW + thứ đã có từ lần import trước
export function approveRow(rows, id) {
  const target = rows.find((r) => r.id === id);
  if (!target) return rows;
  return rows.filter((r) => r.id === id || !(r.status === 'ok' && keyOf(r) === keyOf(target) && r.batch !== target.batch))
    .map((r) => (r.id === id ? { id: r.id, name: r.name, day: r.day, km: r.km, breaks: r.breaks, batch: r.batch, status: 'ok' } : r));
}
