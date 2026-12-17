import { useMemo, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card, { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Select } from '../../components/ui/Field.jsx';
import { Toolbar } from '../../components/ui/Notice.jsx';
import { DAYS, fmtDate, todayDate } from '../../lib/format.js';
import { geo } from '../../lib/sydney.js';
import { MAX_KM, RATES, kmRate, travelReport } from '../../lib/travelCost.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';

const money = (n) => n.toLocaleString('en-AU', { style: 'currency', currency: 'AUD' });
const shiftMonth = (month, n) => { const d = new Date(`${month}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const monthName = (month) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-AU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const suburb = (address) => (address ? address.split(',').slice(-2).join(',').trim() : 'no address');

function Tile({ label, value, note }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-line bg-surface p-4">
      <span className="text-xs font-medium text-muted">{label}</span>
      <strong className="text-[26px] leading-tight tabular-nums">{value}</strong>
      <span className="text-xs text-muted">{note}</span>
    </div>
  );
}

function Issue({ issue, open, action }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p>
          {open ? <button type="button" onClick={() => open(issue.employee, 'calendar')} className="font-semibold hover:text-brand-text hover:underline">{issue.name}</button> : <strong>{issue.name}</strong>}
          <span className="text-muted" title={issue.dates.map(fmtDate).join(', ')}> · {DAYS[issue.weekday].slice(0, 3)} × {issue.dates.length}</span>
        </p>
        <ul className="mt-1 text-[13px]">
          {issue.gaps.filter((g) => g.suggest !== g.paid).map((g, i) => (
            <li key={i}>
              <strong className={g.suggest ? 'text-brand-text' : 'text-warn'}>{g.suggest ? 'Request paid travel' : 'Drop paid travel'}</strong>
              {' '}{g.endTime} → {g.startTime}, {suburb(g.from)} → {suburb(g.to)} (~{g.km} km)
            </li>
          ))}
        </ul>
        <p className="mt-1 text-xs text-muted">Per day: {money(issue.current)} now → {money(issue.best)}</p>
      </div>
      <strong className="text-ok tabular-nums">save {money(issue.saving)}</strong>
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
  const saved = total.without - total.actual;
  const setDismissed = (list) => saveShared({ travelDismissed: list });
  const columns = [
    { header: 'Staff member', cell: (r) => <button type="button" onClick={() => openDetail(r.employee, 'calendar')} className="font-semibold hover:text-brand-text hover:underline">{r.name}</button> },
    { header: 'Broken shifts', cell: (r) => r.broken },
    { header: 'Paid travel trips', cell: (r) => r.trips },
    { header: 'Cost', cell: (r) => money(r.cost) },
  ];

  return (
    <>
      <Toolbar>
        <h2>Travel costs</h2>
        <Select aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)}
          options={Array.from({ length: 13 }, (_, i) => shiftMonth(current, i - 6)).map((m) => [m, monthName(m)])} />
      </Toolbar>

      <div className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3">
        <Tile label="Broken shifts" value={total.broken} note={`${money(total.brokenCost)} in allowances`} />
        <Tile label="Paid travel trips" value={total.trips} note={`${money(total.travelCost)} · ~${Math.round(total.km)} km`} />
        <Tile label="Total this month" value={money(total.actual)} note="broken shift + paid travel" />
        <Tile label="Without paid travel" value={money(total.without)} note={saved >= 0 ? `paid travel saves ${money(saved)}` : `paid travel costs ${money(-saved)} more`} />
        <Tile label="Could still save" value={money(total.potential)} note={`${issues.length} suggestion(s)`} />
      </div>

      <Card title={`Potential paid travel (${issues.length})`}>
        <p className="text-[13px] text-muted">Cheapest mix per staff per day. New paid travel is only suggested up to {MAX_KM} km. Dismiss a suggestion if traffic or road conditions make it impractical.</p>
        {issues.length ? (
          <ul className="divide-y divide-line">
            {issues.map((i) => <Issue key={i.key} issue={i} open={openDetail}
              action={<Button size="sm" onClick={() => setDismissed([...(dismissed || []), i.key])}>Dismiss</Button>} />)}
          </ul>
        ) : <p className="py-3 text-[13px] text-muted">Nothing to optimise this month.</p>}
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

      <Card title={`Cost by staff (${staff.length})`}>
        {staff.length ? <DataTable columns={columns} rows={staff} rowKey={(r) => r.name} /> : <Empty>No broken shifts or paid travel this month.</Empty>}
      </Card>

      <p className="text-xs text-muted">
        Rates: broken shift {money(RATES.allowance1)} (1 break) / {money(RATES.allowance2)} (2 breaks); paid travel {money(RATES.travelFlat)} + {money(kmRate(`${month}-01`))}/km.
        Distances are straight lines between suburbs, so real road distance is usually longer.
        {total.unknown > 0 && ` ${total.unknown} gap(s) or trip(s) have no known distance: only the flat amount is counted and no change is suggested.`}
      </p>
    </>
  );
}
