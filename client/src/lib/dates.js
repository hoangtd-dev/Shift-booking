import { str } from './text.js';

// ---------- Ngày giờ (giữ nguyên giờ địa phương, không đổi múi giờ) ----------
export const pad = (n) => String(n).padStart(2, '0');

function makeDate(y, m, d) {
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

// Nhận d/M/yyyy hoặc yyyy-MM-dd
export function parseDate(s) {
  let m = str(s).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return makeDate(+m[3], +m[2], +m[1]);
  m = str(s).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  return m ? makeDate(+m[1], +m[2], +m[3]) : null;
}

// "2026-12-07T06:00:00" -> "2026-12-07T06:00" (so sánh được bằng chuỗi)
export function normDateTime(s) {
  const m = str(s).match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
  return m ? `${m[1]}T${m[2]}` : null;
}

export function addDays(date, n) {
  const t = new Date(date + 'T00:00:00Z');
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

export const minutes = (dt) => Date.parse(dt + ':00Z') / 60000;

// ---------- Lịch tuần (thứ 2 - chủ nhật) ----------
export const weekdayOf = (date) => (new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7; // 0 = thứ 2
export const mondayOf = (date) => addDays(date, -weekdayOf(date));

export const clock = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
export const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
