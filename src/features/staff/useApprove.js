import { useData } from '../../state/DataContext.jsx';

export function useApprove() {
  const { data, commit } = useData();
  return (employee) => commit({
    employees: data.employees.map((x) => {
      if (x !== employee) return x;
      const { pending, ...rest } = x; // bỏ cờ của bản cũ
      return { ...rest, approved: true };
    }),
  });
}
