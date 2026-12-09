import { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { groupByRegion } from '../../lib/regions.js';
import { useData } from '../../state/DataContext.jsx';

const columns = [
  { header: 'Area', cell: (g) => <strong>{g.region}</strong> },
  { header: 'Staff', cell: (g) => g.people.length },
];

// Bấm ▸ để xem từng người trong khu vực
const people = (g) => (
  <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-x-6">
    {g.people.map((p) => (
      <li key={p.employee.userName} className="py-1">
        {p.employee.userName}
        <span className="text-[13px] text-muted">{p.count ? ` · ${p.count} shift(s)` : ' · no shifts with an address'}</span>
      </li>
    ))}
  </ul>
);

export default function RegionsPage() {
  const { data } = useData();
  const groups = groupByRegion(data);
  return (
    <>
      <p className="mb-3 text-[13px] text-muted">Work areas based on shift addresses. Someone working in several areas appears in each. Use ▸ to see the staff in an area.</p>
      {groups.length
        ? <DataTable columns={columns} rows={groups} rowKey={(g) => g.region} expand={people} alignLast={false} />
        : <Empty>No staff list yet.</Empty>}
    </>
  );
}
