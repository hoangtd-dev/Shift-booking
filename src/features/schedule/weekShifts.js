import { buildMatcher, normName } from '../../lib/names.js';
import { inWeek } from '../../lib/format.js';
import { projectWeek, withoutLeave } from '../../lib/recurrence.js';

// Trả về hàm: tên này có thuộc người đang xem không ('' = tất cả)
export function nameFilter(employees, selected) {
  const term = normName(selected);
  const match = buildMatcher(employees);
  return (name) => !term || [name, ...match(name).map((e) => e.userName)].some((n) => normName(n).includes(term));
}

export function weekShifts(data, monday, selected) {
  const shown = nameFilter(data.employees, selected);
  return withoutLeave(data, projectWeek(data.shifts, monday))
    .filter((s) => inWeek(s, monday) && (!selected || s.eventResources.some((r) => shown(r.userFullName))));
}
