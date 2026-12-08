import { unmatchedNames } from '../../lib/availability.js';
import { useData } from '../../state/DataContext.jsx';
import { Warning } from '../ui/Notice.jsx';

export default function Warnings() {
  const { data, loadErrors } = useData();
  const missing = data.employees.length ? unmatchedNames(data).holidays : [];
  return (
    <>
      {loadErrors.map((m) => <Warning key={m}>{m}</Warning>)}
      {missing.length > 0 && (
        <Warning>
          <details>
            <summary>⚠ {missing.length} tên trong danh sách nghỉ phép không khớp nhân viên nào — những người này có thể vẫn hiện là "rảnh"</summary>
            <ul className="list-disc pl-6">{missing.map((n) => <li key={n}>{n}</li>)}</ul>
          </details>
        </Warning>
      )}
    </>
  );
}
