import { REVIEWS, todayDate } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';

// Tích / bỏ tích một mục duyệt; tích thì ghi ngày hôm nay. Bản cũ có approved thì bỏ cờ đó.
export function useReview() {
  const { data, commit } = useData();
  return (employee, id, checked) => commit({
    employees: data.employees.map((x) => {
      if (x !== employee) return x;
      const { approved, pending, ...rest } = x;
      return { ...rest, [id]: checked ? todayDate() : undefined };
    }),
  });
}
