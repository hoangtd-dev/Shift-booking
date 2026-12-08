import Card, { CardGrid, Empty } from '../../components/ui/Card.jsx';
import { groupByRegion } from '../../lib/regions.js';
import { useData } from '../../state/DataContext.jsx';

export default function RegionsPage() {
  const { data } = useData();
  const groups = groupByRegion(data);
  return (
    <>
      <p className="mb-3 text-[13px] text-muted">Khu vực làm việc theo địa chỉ các ca. Một người làm nhiều khu sẽ xuất hiện ở nhiều mục.</p>
      {groups.length ? (
        <CardGrid>
          {groups.map((g) => (
            <Card key={g.region} title={`${g.region} (${g.people.length})`}>
              <ul>
                {g.people.map((p) => (
                  <li key={p.employee.userName} className="border-t border-line py-2">
                    {p.employee.userName}
                    <span className="text-[13px] text-muted">{p.count ? ` · ${p.count} ca` : ' · chưa có ca có địa chỉ'}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </CardGrid>
      ) : <Empty>Chưa có danh sách nhân viên.</Empty>}
    </>
  );
}
