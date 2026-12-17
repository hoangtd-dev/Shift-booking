import { PendingBadge } from '../../components/ui/Badge.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import CopyButton from '../../components/ui/CopyButton.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Collapsible, Warning } from '../../components/ui/Notice.jsx';
import { projectWeek, withoutLeave } from '../../lib/recurrence.js';
import { DAYS, distanceText, suburb, timeRange, isExternal, titleCase } from '../../lib/format.js';
import { geo, sydneySuburb } from '../../lib/sydney.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import PossibleSwaps from './PossibleSwaps.jsx';
import { NO_FILTER, matchesFilters } from '../staff/StaffFilters.jsx';
import { searchStaff, searchSwaps } from './searchStaff.js';

export default function SearchResults({ end }) {
  const { data } = useData();
  const { search, week } = useUi();
  const { days, start, gender, languages } = search;
  if (!end) return null;
  if (!data.employees.length) return <Empty>No staff list yet. Add staff in the "Staff" tab or import data in Settings.</Empty>;
  if (!days.length) return <Warning>Select at least one day.</Warning>;

  const area = search.area.trim();
  const found = area ? sydneySuburb(area) : null;
  const target = found ? geo(`${found[0]} NSW ${found[1]}`) : null;
  const view = { ...data, shifts: withoutLeave(data, projectWeek(data.shifts, week)) };
  // bộ lọc nhân viên giống trang Staff (giới tính và ngôn ngữ đã xử lý riêng ở trên)
  const { name, type, clientType, serviceType, performance, pending, source } = search;
  const match = (e) => matchesFilters(e, { ...NO_FILTER, name, type, clientType, serviceType, performance, pending, source });
  const { results, onLeave } = searchStaff(view, { week, days, start, end, gender, languages, target, match });
  // người của công ty đứng trước, hết lựa chọn mới tới thuê ngoài (giữ thứ tự gần → xa trong từng nhóm)
  const groups = [['Own staff', results.filter((r) => !isExternal(r.employee))], ['External (TCG)', results.filter((r) => isExternal(r.employee))]];
  const swaps = search.swap ? searchSwaps(view, { week, days, start, end, gender, languages, target, match })
    .sort((a, b) => isExternal(a.employee) - isExternal(b.employee)) : null;

  const dayCell = (free, d) => {
    if (!free.has(d)) return <span className="text-muted">—</span>;
    const s = free.get(d).nearest;
    return (
      <div>
        <span className="font-semibold text-ok">Free</span>
        {s && <div className="text-[12px] text-muted">Shift {timeRange(s)} · {suburb(s.eventScheduleAddress)}</div>}
      </div>
    );
  };
  const columns = [
    { header: 'Staff', cell: ({ employee }) => <div className="flex items-center gap-1.5"><strong>{employee.userName}</strong><CopyButton text={employee.userName} /><PendingBadge employee={employee} /></div> },
    ...(target ? [{ header: 'Distance', cell: ({ distance }) => (distance ? distanceText(distance) : 'Area unknown') }] : []),
    ...[...days].sort((a, b) => a - b).map((d) => ({ header: DAYS[d], cell: ({ free }) => dayCell(free, d) })),
  ];

  return (
    <>
      {area && !target && <Warning>No Sydney suburb matches "{area}", so the list is not sorted by distance.</Warning>}
      <h2>{results.length} staff available</h2>
      <p className="mb-3 text-[13px] text-muted">
        {start} - {end}{end <= start && ' (overnight)'}{target && ` · sorted nearest first from ${titleCase(target.name)}`}
      </p>
      {groups.map(([title, rows]) => (rows.length > 0 || title === 'Own staff') && (
        <section key={title} className="mb-4">
          <h3 className="mb-2 font-semibold">{title} ({rows.length})</h3>
          {rows.length > 0
            ? <DataTable columns={columns} rows={rows} rowKey={(r) => r.employee.userName} alignLast={false} />
            : <p className="text-[13px] text-muted">None available.</p>}
        </section>
      ))}
      {onLeave.length > 0 && (
        <Collapsible summary={`On leave (${onLeave.length})`}>
          {onLeave.map(([e, list]) => <li key={e.userName}>{e.userName}: {list.join(', ')}</li>)}
        </Collapsible>
      )}
      {swaps && <PossibleSwaps results={swaps} days={days} target={target} />}
    </>
  );
}
