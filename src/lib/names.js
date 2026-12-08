import { str } from './text.js';

// ---------- Tên ----------
export const normName = (s) =>
  str(s).normalize('NFC').replace(/[()"']/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
const withoutNickname = (s) => normName(str(s).replace(/\([^)]*\)/g, ' '));

/* Trả về hàm: tên bất kỳ -> danh sách nhân viên khớp.
   Ưu tiên khớp đúng userName; nếu không có mới thử các biến thể. */
export function buildMatcher(employees) {
  const exact = new Map();
  const alias = new Map();
  const add = (map, key, emp) => {
    if (!key) return;
    if (!map.has(key)) map.set(key, new Set());
    map.get(key).add(emp);
  };
  for (const e of employees) {
    add(exact, normName(e.userName), e);
    const full = `${e.firstName} ${e.lastName}`;
    add(alias, normName(full), e);
    add(alias, withoutNickname(e.userName), e);
    add(alias, withoutNickname(full), e);
  }
  const cache = new Map(); // cùng một tên được hỏi rất nhiều lần
  const find = (name) => {
    const key = normName(name);
    const found = exact.get(key) || alias.get(key) || alias.get(withoutNickname(name));
    return found ? [...found] : [];
  };
  return (name) => {
    if (!cache.has(name)) cache.set(name, find(name));
    return cache.get(name);
  };
}
