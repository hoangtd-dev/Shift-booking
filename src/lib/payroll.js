import { addDays } from './dates.js';

/* Cài đặt payroll, superadmin đổi được trong Settings (lưu chung cho mọi người).
   level2Rate mặc định: SCHADS Home care – disability level 2.1 từ 01/12/2026 (nguồn thứ cấp, cần đối chiếu pay guide).
   allowance1 / 2: phụ cấp broken shift 1 / 2 lần nghỉ. */
export const PAY_DEFAULTS = { payrollStart: '2026-12-21', level2Rate: 33.19, allowance1: 21.81, allowance2: 28.87 };

export const payOf = (shared = {}) => Object.fromEntries(Object.entries(PAY_DEFAULTS).map(([k, v]) => [k, shared[k] || v]));

// Thứ 2 đầu chu kỳ 2 tuần chứa `date`, tính từ mốc `anchor` (cả trước lẫn sau mốc)
export const cycleStart = (date, anchor) => {
  const days = Math.round((Date.parse(date) - Date.parse(anchor)) / 86400000);
  return addDays(anchor, Math.floor(days / 14) * 14);
};

// Tiền phải trả cho giờ overtime: [giờ x1.5, giờ x2] x lương level 2 (không cộng casual loading)
export const overtimePay = ([at15, at20], pay) => Math.round((at15 * 1.5 + at20 * 2) * pay.level2Rate * 100) / 100;
