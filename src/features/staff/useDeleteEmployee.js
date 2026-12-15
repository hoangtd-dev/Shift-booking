import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import { buildMatcher } from '../../lib/names.js';
import { useData } from '../../state/DataContext.jsx';

export function useDeleteEmployee() {
  const { data, commit } = useData();
  return async (employee) => {
    if (!await confirmDialog({ title: 'Delete staff member?', message: `Delete ${employee.userName}?\nTheir leave is also deleted and their shifts become unassigned.` })) return false;
    const match = buildMatcher(data.employees);
    // chỉ gỡ khi tên khớp duy nhất người này
    const isOnly = (name) => { const m = match(name); return m.length === 1 && m[0] === employee; };
    return commit({
      employees: data.employees.filter((e) => e !== employee),
      shifts: data.shifts.map((s) => ({ ...s, eventResources: s.eventResources.filter((r) => !isOnly(r.userFullName)) })),
      holidays: data.holidays.filter((x) => !isOnly(x.name)),
    });
  };
}
