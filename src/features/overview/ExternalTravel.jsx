import Card from '../../components/ui/Card.jsx';
import { isExternal } from '../../lib/format.js';
import { buildMatcher } from '../../lib/names.js';
import { isCancelled, isTravel } from '../../lib/shifts.js';
import { useData } from '../../state/DataContext.jsx';

// Paid travel không áp dụng cho người thuê ngoài: cảnh báo ai đang có ca Travel paid
export default function ExternalTravel({ open }) {
  const { data } = useData();
  const match = buildMatcher(data.employees);
  const counts = new Map();
  for (const s of data.shifts) {
    if (!isTravel(s) || isCancelled(s)) continue;
    for (const e of new Set(s.eventResources.flatMap((r) => match(r.userFullName)))) {
      if (isExternal(e)) counts.set(e, (counts.get(e) || 0) + 1);
    }
  }
  const external = data.employees.filter(isExternal).length;
  return (
    <Card title={`External staff with paid travel (${counts.size})`}>
      {!counts.size && <p className="text-[13px] text-muted">{external ? `None of the ${external} external staff has paid travel.` : 'No staff is marked External (TCG) yet.'}</p>}
      <ul className="divide-y divide-line">
        {[...counts].map(([e, n]) => (
          <li key={e.userName}>
            <button type="button" onClick={() => open(e)} className="flex w-full items-center justify-between gap-3 py-1.5 text-left hover:text-brand-text">
              <strong>{e.userName}</strong><span className="text-[13px] text-warn">{n} paid travel shift(s)</span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
