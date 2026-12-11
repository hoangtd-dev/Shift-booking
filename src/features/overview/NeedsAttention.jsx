import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';

const LIMIT = 5;

function Panel({ title, count, children, empty }) {
  return (
    <Card title={`${title} (${count})`} className="mb-0">
      {count ? children : <p className="text-[13px] text-muted">{empty}</p>}
    </Card>
  );
}

const Row = ({ onClick, children }) => (
  <button type="button" onClick={onClick} className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-surface-2">{children}</button>
);

// Việc cần xử lý: duyệt chưa xong, vi phạm SCHADS, Bấm một dòng để mở Staff detail.
export default function NeedsAttention({ stats, open, go, admin }) {
  const more = (n, tab) => n > LIMIT && (
    <button type="button" onClick={() => go(tab)} className="mt-1 px-2 text-[13px] text-brand-text hover:underline">View all {n}</button>
  );
  return (
    <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-3.5">
      <Panel title="Pending approval" count={stats.pending.length} empty="Everyone is approved.">
        {stats.pending.slice(0, LIMIT).map(({ employee, percent }) => (
          <Row key={employee.userName} onClick={() => open(employee)}>
            <span className="min-w-0 flex-1 truncate font-medium">{employee.userName}</span>
            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-3"><span className="block h-full bg-brand" style={{ width: `${percent}%` }} /></span>
            <span className="w-9 text-right text-[13px] text-muted">{percent}%</span>
          </Row>
        ))}
        {more(stats.pending.length, 'staff')}
      </Panel>
      {admin && <Panel title="Award warnings" count={stats.warned.length} empty="No warnings this week.">
        {stats.warned.slice(0, LIMIT).map((r) => {
          const high = r.issues.filter((i) => i.level === 'high').length;
          return (
            <Row key={r.employee.userName} onClick={() => open(r.employee)}>
              <span className="min-w-0 flex-1 truncate font-medium">{r.employee.userName}</span>
              {high > 0 && <Badge tone="bad">{high} breach</Badge>}
              {r.issues.length - high > 0 && <Badge tone="warn">{r.issues.length - high} check</Badge>}
            </Row>
          );
        })}
        {more(stats.warned.length, 'award')}
      </Panel>}
    </div>
  );
}
