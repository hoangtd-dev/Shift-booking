import { useMemo, useState } from 'react';
import Badge from '../../components/ui/Badge.jsx';
import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Select } from '../../components/ui/Field.jsx';
import { Toolbar } from '../../components/ui/Notice.jsx';
import { DAYS, todayDate } from '../../lib/format.js';
import { geo } from '../../lib/sydney.js';
import { RATES, SCENARIOS, kmRate, travelReport } from '../../lib/travelCost.js';
import { approveRow } from '../../lib/travelImport.js';
import { payOf } from '../../lib/payroll.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';

const tripText = (r) => `${r.km} km · ${r.breaks} trip${r.breaks > 1 ? 's' : ''}`;
const money = (n) => n.toLocaleString('en-AU', { style: 'currency', currency: 'AUD' });
const shiftMonth = (month, n) => { const d = new Date(`${month}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const monthName = (month) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-AU', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const HEAD = 'px-3 py-2 text-right text-[11.5px] font-semibold uppercase tracking-wide text-muted';
const CELL = 'px-3 py-2.5 text-right tabular-nums';
const SCENARIO_LABELS = { none: 'Without paid travel', current: 'Current paid travel', upcoming: 'All upcoming paid travel' };

// So 3 kịch bản; "Saving" = rẻ hơn so với không có paid travel (âm = tốn hơn)
function Compare({ report }) {
  const saved = (n) => <span className={n > 0 ? 'font-semibold text-ok' : n < 0 ? 'font-semibold text-bad' : 'text-muted'}>{money(n)}</span>;
  return (
    <div className="mb-4 overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-line">
            <th className={`${HEAD} text-left!`}>Broken shift</th>
            {['Broken shifts', 'Trips', 'Cost / month', 'Saving / month', 'Cost / year', 'Saving / year'].map((h) => <th key={h} className={HEAD}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {SCENARIOS.map((m) => {
            const t = report.month[m];
            return (
              <tr key={m} className="border-b border-line last:border-0">
                <th className="px-3 py-2.5 text-left font-semibold">{SCENARIO_LABELS[m]}</th>
                <td className={CELL}>{t.broken}<span className="block text-xs text-muted">{t.level1} lv1 · {t.level2} lv2</span></td>
                <td className={CELL}>{t.trips}</td>
                <td className={CELL}>{money(t.cost)}</td>
                <td className={CELL}>{m === 'none' ? '—' : saved(report.month.none.cost - t.cost)}</td>
                <td className={CELL}>{money(report.year[m])}</td>
                <td className={CELL}>{m === 'none' ? '—' : saved(report.year.none - report.year[m])}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// Danh sách theo SW: mỗi SW 1 dòng, mỗi thứ 1 thẻ
function ByStaff({ title, items, empty, open, render }) {
  const groups = new Map();
  for (const item of items) groups.set(item.name, [...(groups.get(item.name) || []), item]);
  return (
    <Card title={`${title} (${groups.size})`}>
      {groups.size ? (
        <ul className="divide-y divide-line">
          {[...groups].sort((a, b) => a[0].localeCompare(b[0], 'vi')).map(([name, list]) => (
            <li key={name} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 py-2">
              <button type="button" onClick={() => open(list[0].employee, 'calendar')} className="w-56 text-left font-semibold hover:text-brand-text hover:underline">{name}</button>
              <span className="flex flex-1 flex-wrap gap-2">
                {list.sort((a, b) => a.day - b.day).map((i) => (
                  <span key={i.key} className="inline-flex items-center gap-1.5 rounded-lg bg-surface-2 px-2.5 py-1 text-xs">
                    <strong>{DAYS[i.day].slice(0, 3)}</strong>{render(i)}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      ) : <p className="text-[13px] text-muted">{empty}</p>}
    </Card>
  );
}

/* Broken shift và paid travel: so sánh theo tháng / năm, ai đang broken shift, ai đang có travel, travel chờ áp dụng. */
export default function TravelPage({ active }) {
  const { data, settings, saveShared } = useData();
  const { openDetail } = useUi();
  const current = todayDate().slice(0, 7);
  const [month, setMonth] = useState(current);
  const stored = settings.shared.travelRows;
  const imported = useMemo(() => stored || [], [stored]);
  const report = useMemo(() => (active ? travelReport(data, month, geo, imported, payOf(settings.shared)) : null), [active, data, month, imported, settings.shared]);
  if (!active) return null;

  const saveRows = (travelRows) => saveShared({ travelRows });
  const review = imported.filter((r) => r.status === 'pending');
  const remove = async (r) => {
    if (await confirmDialog({ title: 'Delete upcoming paid travel?', message: `Delete the upcoming paid travel of ${r.name} on ${DAYS[r.day]}?` })) saveRows(imported.filter((x) => x.id !== r.id));
  };
  // km thật của một ca travel trong lịch; để trống thì dùng km ước tính theo suburb
  const setKm = (t, value) => {
    const km = value.trim() === '' ? null : Number(value);
    if (km === t.km || (km !== null && !(km >= 0))) return;
    const others = imported.filter((r) => r.status !== 'ok' || r.name !== t.name || r.day !== t.day);
    saveRows(km === null ? others : [...others, { id: `km-${t.key}`, name: t.name, day: t.day, km, breaks: Math.min(t.trips, 2), status: 'ok', batch: 'manual' }]);
  };

  return (
    <>
      <Toolbar>
        <div>
          <h2>Travel costs</h2>
          <p className="text-xs text-muted">
            Broken {money(payOf(settings.shared).allowance1)} / {money(payOf(settings.shared).allowance2)} · Travel {money(RATES.travelFlat)} + {money(kmRate(`${month}-01`))}/km
          </p>
        </div>
        <Select aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)}
          options={Array.from({ length: 13 }, (_, i) => shiftMonth(current, i - 6)).map((m) => [m, monthName(m)])} />
      </Toolbar>

      <Compare report={report} />

      {review.length > 0 && (
        <Card title={`Imported rows to review (${review.length})`}>
          <ul className="divide-y divide-line">
            {review.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                <strong>{r.name}</strong>
                <span className="text-muted">{DAYS[r.day].slice(0, 3)}</span>
                <span className="tabular-nums">{tripText(r)}</span>
                <Badge tone="warn">{r.reason}</Badge>
                <span className="ml-auto flex gap-2">
                  <Button size="sm" variant="success" onClick={() => saveRows(approveRow(imported, r.id))}>Approve</Button>
                  <Button size="sm" onClick={() => saveRows(imported.filter((x) => x.id !== r.id))}>Reject</Button>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <ByStaff title="Broken shift without paid travel" items={report.broken} open={openDetail} empty="No broken shifts."
        render={(i) => <span>lv{i.level}</span>} />

      <ByStaff title="Broken shift with current paid travel" items={report.travel} open={openDetail} empty="Nobody is on paid travel."
        render={(t) => (
          <>
            <span>{t.trips} trip{t.trips > 1 ? 's' : ''}</span>
            <input type="number" min="0" step="0.1" key={t.km ?? 'auto'} defaultValue={t.km ?? ''} placeholder={t.known ? `~${t.estimate}` : '?'}
              aria-label={`km for ${t.name} on ${DAYS[t.day]}`} onBlur={(e) => setKm(t, e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
              className="w-16 rounded border border-line bg-surface px-1.5 py-0.5 text-right tabular-nums outline-none focus:border-brand" />
            <span>km</span>
          </>
        )} />

      <ByStaff title="Upcoming paid travel · pending to apply" items={report.upcoming} open={openDetail} empty="Nothing waiting to be applied."
        render={(r) => (
          <>
            <span className="tabular-nums">{tripText(r)}</span>
            {!r.gap && <Badge tone="warn">no break in schedule</Badge>}
            <button type="button" aria-label={`Remove ${r.name} ${DAYS[r.day]}`} onClick={() => remove(r)} className="text-muted hover:text-bad">✕</button>
          </>
        )} />
    </>
  );
}
