import { PendingBadge } from '../../components/ui/Badge.jsx';
import CopyButton from '../../components/ui/CopyButton.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { DAYS, distanceText, suburb, timeRange } from '../../lib/format.js';
import { WORK_END, WORK_START } from '../../lib/swap.js';

const hm = (dt) => dt.slice(11);

/* Phần riêng: nhân viên chỉ nhận được việc nếu dời các ca "possible" của họ. Không gộp với danh sách rảnh hẳn. */
export default function PossibleSwaps({ results, days, target }) {
  const dayCell = (swaps, d) => {
    if (!swaps.has(d)) return <span className="text-muted">—</span>;
    return (
      <div className="flex flex-col gap-1">
        <span className="font-semibold text-warn">Swap needed</span>
        {swaps.get(d).map(({ shift, start, end }) => (
          <div key={`${shift.id}|${shift.originalShiftStart}`} className="text-[12px]">
            Move {timeRange(shift)} → <strong>{hm(start)} - {hm(end)}</strong>
            <span className="text-muted"> · {suburb(shift.eventScheduleAddress)}</span>
          </div>
        ))}
      </div>
    );
  };
  const columns = [
    { header: 'Staff', cell: ({ employee }) => <div className="flex items-center gap-1.5"><strong>{employee.userName}</strong><CopyButton text={employee.userName} /><PendingBadge employee={employee} /></div> },
    ...(target ? [{ header: 'Distance', cell: ({ distance }) => (distance ? distanceText(distance) : 'Area unknown') }] : []),
    ...[...days].sort((a, b) => a - b).map((d) => ({ header: DAYS[d], cell: ({ swaps }) => dayCell(swaps, d) })),
  ];
  return (
    <section className="mt-8">
      <h2>{results.length} staff available by swapping a shift</h2>
      <p className="mb-3 text-[13px] text-muted">
        Only shifts marked “Possible” are moved, to a free time the same day between {WORK_START} and {WORK_END}. Fewest moves first.
      </p>
      {results.length
        ? <DataTable columns={columns} rows={results} rowKey={(r) => r.employee.userName} alignLast={false} />
        : <p className="text-muted">No one can free up this time by swapping.</p>}
    </section>
  );
}
