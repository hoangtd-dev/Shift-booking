import Badge, { PendingBadge } from '../../components/ui/Badge.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Collapsible, Warning } from '../../components/ui/Notice.jsx';
import { distanceText, hoursText, isExternal } from '../../lib/format.js';

export default function SwapResults({ result, shift }) {
  const columns = [
    { header: 'Staff member', cell: (c) => <div><strong>{c.employee.userName}</strong>{isExternal(c.employee) && <Badge tone="brand" className="ml-1">TCG</Badge>}<PendingBadge employee={c.employee} /></div> },
    {
      header: 'Suggested time',
      cell: (c) => (
        <div>
          <strong>{c.start} - {c.end}</strong>
          {c.start !== shift.originalShiftStart.slice(11) && <div className="text-[13px] text-muted">time changed</div>}
          {c.otherTimes > 0 && <div className="text-[13px] text-muted">{c.otherTimes} other time(s)</div>}
        </div>
      ),
    },
    { header: 'Distance', cell: (c) => (c.distance ? distanceText(c.distance) : 'Unknown') },
    { header: 'Hours after taking it (1 / 2 weeks)', cell: (c) => `${hoursText(c.total)} / ${hoursText(c.fortnight)}` },
    {
      header: 'SCHADS',
      cell: (c) => (c.issues.length ? (
        <div>
          <Badge tone="warn">Check</Badge>
          {c.issues.map((i) => <div key={i.text} className="text-[13px] text-muted">{i.text}</div>)}
        </div>
      ) : <Badge tone="ok">No new issues</Badge>),
    },
  ];
  return (
    <>
      {result.region
        ? <p className="text-[13px] text-muted">Only staff with shifts in this area are considered: <strong>{result.region}</strong></p>
        : <Warning>The area of this shift is unknown, so all staff are considered.</Warning>}
      {result.current.map((c) => (
        <p key={c.employee.userName} className="text-[13px] text-muted">
          Current: {c.employee.userName} · {c.distance ? distanceText(c.distance) : 'distance unknown'}
        </p>
      ))}
      <h2 className="my-2.5">{result.candidates.length} possible replacement(s)</h2>
      {result.candidates.length
        ? <DataTable columns={columns} rows={result.candidates} rowKey={(c) => c.employee.userName} />
        : <Empty>No suitable person found. Try removing the gender filter or widening the time window.</Empty>}
      {result.rejected.length > 0 && (
        <Collapsible summary={`Free but would breach SCHADS (${result.rejected.length})`}>
          {result.rejected.map((c) => (
            <li key={c.employee.userName}>{c.employee.userName}: {c.issues.filter((i) => i.level === 'high').map((i) => i.text).join(' ')}</li>
          ))}
        </Collapsible>
      )}
    </>
  );
}
