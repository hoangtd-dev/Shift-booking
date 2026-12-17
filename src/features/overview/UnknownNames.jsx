import { useCan } from '../../auth/SessionContext.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import { buildMatcher } from '../../lib/names.js';
import { useData } from '../../state/DataContext.jsx';

/* TẠM THỜI: tên trong eventResources của ca không khớp staff nào, để xem và xoá.
   Gỡ tính năng: xoá file này và 2 dòng UnknownNames trong OverviewPage.jsx. */
export default function UnknownNames() {
  const { data, commit } = useData();
  const { remove } = useCan('staff');
  const match = buildMatcher(data.employees);
  const counts = new Map(); // tên -> số ca
  for (const s of data.shifts) {
    for (const name of new Set(s.eventResources.map((r) => r.userFullName))) {
      if (name && !match(name).length) counts.set(name, (counts.get(name) || 0) + 1);
    }
  }
  const list = [...counts].sort((a, b) => a[0].localeCompare(b[0], 'vi'));
  if (!remove || !list.length) return null;

  // gỡ tên khỏi ca; ca không còn ai thì xoá luôn ca (ca vốn chưa gán ai thì giữ nguyên)
  const drop = async (names) => {
    const gone = new Set(names);
    const label = names.length === 1 ? names[0] : `${names.length} names`;
    if (!await confirmDialog({ title: 'Delete from schedule?', message: `Remove ${label} from all shifts? Shifts with nobody left are deleted.` })) return;
    commit({
      shifts: data.shifts.flatMap((s) => {
        const eventResources = s.eventResources.filter((r) => !gone.has(r.userFullName));
        if (eventResources.length === s.eventResources.length) return [s];
        return eventResources.length ? [{ ...s, eventResources }] : [];
      }),
    });
  };

  return (
    <Card title={`Names not in staff list (${list.length})`}>
      <ul className="divide-y divide-line">
        {list.map(([name, count]) => (
          <li key={name} className="flex items-center justify-between gap-3 py-1.5">
            <span><strong>{name}</strong><span className="text-[13px] text-muted"> · {count} shift(s)</span></span>
            <Button size="sm" variant="danger" onClick={() => drop([name])}>Delete</Button>
          </li>
        ))}
      </ul>
      <Button size="sm" variant="danger" className="mt-3" onClick={() => drop(list.map(([name]) => name))}>Delete all</Button>
    </Card>
  );
}
