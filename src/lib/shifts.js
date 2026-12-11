// ---------- Lịch & tìm người rảnh ----------
export const sortShifts = (shifts) => shifts.slice().sort((a, b) =>
  a.originalShiftStart.localeCompare(b.originalShiftStart) ||
  a.originalShiftEnd.localeCompare(b.originalShiftEnd));

// Ca loại Travel paid (đi lại), hiển thị màu khác ca chính
export const isTravel = (s) => /^travel paid$/i.test((s.clientType || '').trim());
export const isCancelled = (s) => /cancel/i.test(s.statusLabel || '');
