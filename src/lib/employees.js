import { buildMatcher } from './names.js';

export const byName = (a, b) => a.userName.localeCompare(b.userName, 'vi');
export const sortedNames = (employees) => employees.map((e) => e.userName).sort((a, b) => a.localeCompare(b, 'vi'));

// Trả về hàm: ca này có phải của `employee` không
export function shiftOwnedBy(employees, employee) {
  const match = buildMatcher(employees);
  return (s) => s.eventResources.some((r) => match(r.userFullName).includes(employee));
}
