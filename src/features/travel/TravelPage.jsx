import { useMemo, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card, { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Select } from '../../components/ui/Field.jsx';
import { Toolbar } from '../../components/ui/Notice.jsx';
import { DAYS, fmtDate, todayDate } from '../../lib/format.js';
import { geo } from '../../lib/sydney.js';
import { RATES, kmRate, travelReport } from '../../lib/travelCost.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';

const money = (n) => n.toLocaleString('en-AU', { style: 'currency', currency: 'AUD' });
const shiftMonth = (month, n) => { const d = new Date(`${month}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const monthName = (month) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-AU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
// chỉ lấy tên suburb: "x st, liverpool, nsw 2170" -> "liverpool"
const suburb = (address) => (address || '').split(',').map((p) => p.trim()).filter((p) => p && !/^(nsw|vic|qld|sa|wa|tas|act|nt)\b|^\d{4}$|^australia$/i.test(p)).pop() || 'no address';

function Tile({ label, value, note }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <strong className="text-2xl tabular-nums">{value}</strong>
      {note && <p className="text-xs text-muted">{note}</p>}
    </div>
  );
}

// 1 dòng: ai, thứ nào · việc cần làm · tiền tiết kiệm · nút
function Issue({ issue, open, action }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
      <span className="w-52 shrink-0" title={issue.dates.map(fmtDate).join(', ')}>
        {open ? <button type="button" onClick={() => open(issue.employee, 'calendar')} className="font-semibold hover:text-brand-text hover:underline">{issue.name}</button> : <strong>{issue.name}</strong>}
        <span className="text-[13px] text-muted"> · {DAYS[issue.weekday].slice(0, 3)} ×{issue.dates.length}</span>
      </span>
      <span className="min-w-60 flex-1 text-[13px]">
        {issue.gaps.filter((g) => g.suggest !== g.paid).map((g, i) => (
          <span key={i} className="block">
            <strong className={g.suggest ? 'text-brand-text' : 'text-warn'}>{g.suggest ? 'Add travel' : 'Drop travel'}</strong>
            {' '}{g.endTime}–{g.startTime} · {suburb(g.from)} → {suburb(g.to)} · {g.km} km
          </span>
        ))}
      </span>
      <strong className="text-ok tabular-nums">{money(issue.saving)}</strong>
      {action}
    </li>
  );
}

/* Chi phí broken shift + paid travel theo tháng, và các chỗ có thể tối ưu (admin / superadmin). */
export default function TravelPage({ active }) {
  const { data, settings, saveShared } = useData();
  const { openDetail } = useUi();
  const current = todayDate().slice(0, 7);
  const [month, setMonth] = useState(current);
  const dismissed = settings.shared.travelDismissed;
  const report = useMemo(() => (active ? travelReport(data, month, geo, dismissed || []) : null), [active, data, month, dismissed]);
  if (!active) return null;

  const { total, issues, staff } = report;
  const setDismissed = (list) => saveShared({ travelDismissed: list });
  const columns = [
    { header: 'Staff member', cell: (r) => <button type="button" onClick={() => openDetail(r.employee, 'calendar')} className="font-semibold hover:text-brand-text hover:underline">{r.name}</button> },
    { header: 'Broken shifts', cell: (r) => r.broken },
    { header: 'Paid travel', cell: (r) => r.trips },
    { header: 'Cost', cell: (r) => money(r.cost) },
  ];

  return (
    <>
      <Toolbar>
        <div>
          <h2>Travel costs</h2>
          <p className="text-xs text-muted">
            Broken {money(RATES.allowance1)} / {money(RATES.allowance2)} · Travel {money(RATES.travelFlat)} + {money(kmRate(`${month}-01`))}/km · Straight-line km
            {total.unknown > 0 && ` · ${total.unknown} without distance`}
          </p>
        </div>
        <Select aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)}
          options={Array.from({ length: 13 }, (_, i) => shiftMonth(current, i - 6)).map((m) => [m, monthName(m)])} />
      </Toolbar>

      <div className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
        <Tile label="Broken shifts" value={total.broken} note={money(total.brokenCost)} />
        <Tile label="Paid travel" value={total.trips} note={money(total.travelCost)} />
        <Tile label="Total" value={money(total.actual)} />
        <Tile label="Without paid travel" value={money(total.without)} />
        <Tile label="Could save" value={money(total.potential)} />
      </div>

      <Card title={`Suggestions (${issues.length})`}>
        {issues.length ? (
          <ul className="divide-y divide-line">
            {issues.map((i) => <Issue key={i.key} issue={i} open={openDetail}
              action={<Button size="sm" onClick={() => setDismissed([...(dismissed || []), i.key])}>Dismiss</Button>} />)}
          </ul>
        ) : <p className="py-3 text-[13px] text-muted">Nothing to optimise.</p>}
        {report.dismissed.length > 0 && (
          <details className="mt-2 border-t border-line pt-2">
            <summary className="cursor-pointer text-[13px] text-muted">Dismissed ({report.dismissed.length})</summary>
            <ul className="divide-y divide-line opacity-70">
              {report.dismissed.map((i) => <Issue key={i.key} issue={i}
                action={<Button size="sm" onClick={() => setDismissed(dismissed.filter((k) => k !== i.key))}>Restore</Button>} />)}
            </ul>
          </details>
        )}
      </Card>

      <Card title="Cost by staff">
        {staff.length ? <DataTable columns={columns} rows={staff} rowKey={(r) => r.name} /> : <Empty>No data.</Empty>}
      </Card>
    </>
  );
}
