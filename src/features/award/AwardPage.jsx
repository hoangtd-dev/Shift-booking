import { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { WeekInput } from '../../components/ui/Field.jsx';
import { Toolbar } from '../../components/ui/Notice.jsx';
import { checkRules, awardReport } from '../../lib/award.js';
import { cn } from '../../lib/cn.js';
import Badge from '../../components/ui/Badge.jsx';
import { hoursText } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';

const high = (r) => r.issues.filter((i) => i.level === 'high').length;

const columns = [
  { header: 'Staff member', cell: (r) => <strong>{r.employee.userName}</strong> },
  {
    header: 'Issues',
    cell: (r) => (
      <span className="inline-flex items-center gap-1.5">
        {high(r) > 0 && <Badge tone="bad">{high(r)} breach</Badge>}
        {r.issues.length - high(r) > 0 && <Badge tone="warn">{r.issues.length - high(r)} check</Badge>}
      </span>
    ),
  },
  { header: 'Per week', cell: (r) => hoursText(r.total) },
  { header: 'Per fortnight', cell: (r) => hoursText(r.fortnight) },
  { header: 'Broken shift days', cell: (r) => r.broken },
];

// Bấm ▸ để xem chi tiết từng vấn đề
const details = (r) => (
  <ul>
    {r.issues.map((i) => (
      <li key={i.text} className="relative py-1 pl-3.5 text-[13px]">
        <span className={cn('absolute left-0 top-3 size-1.5 rounded-full', i.level === 'high' ? 'bg-bad' : 'bg-warn')} />
        {i.text}
      </li>
    ))}
  </ul>
);

const RULES = checkRules();

export default function AwardPage() {
  const { data } = useData();
  const { week, pickWeek, weekDate } = useUi();
  const results = awardReport(data, week).filter((r) => r.issues.length)
    .sort((a, b) => high(b) - high(a) || b.issues.length - a.issues.length);
  return (
    <>
      <Toolbar>
        <div className="max-w-3xl">
          <h2>SCHADS warnings</h2>
          <p className="text-[13px] text-muted">
            <a className="text-brand-text underline" href="https://awards.fairwork.gov.au/MA000100.html" target="_blank" rel="noreferrer">View Award MA000100</a>
          </p>
        </div>
        <WeekInput date={weekDate} onPick={pickWeek} />
      </Toolbar>
      {/* đóng sẵn; bấm tiêu đề để mở */}
      <details className="group mb-4 rounded-2xl border border-line bg-surface">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-90">▸</span>
          <h2>Checks applied ({RULES.length})</h2>
        </summary>
        <ul className="border-t border-line px-5 py-2">
          {RULES.map(([rule, text]) => <li key={rule} className="border-b border-line py-2 text-sm last:border-0">{text}</li>)}
        </ul>
      </details>
      {results.length ? <DataTable columns={columns} rows={results} rowKey={(r) => r.employee.userName} expand={details} alignLast={false} /> : <Empty>No issues found this week.</Empty>}
    </>
  );
}
