// ---------- Lịch & tìm người rảnh ----------
export const sortShifts = (shifts) => shifts.slice().sort((a, b) =>
  a.originalShiftStart.localeCompare(b.originalShiftStart) ||
  a.originalShiftEnd.localeCompare(b.originalShiftEnd));

export const isCancelled = (s) => /cancel/i.test(s.statusLabel || '');
