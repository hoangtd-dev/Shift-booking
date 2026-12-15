import { useCallback, useEffect, useState } from 'react';
import { useCan } from '../../auth/SessionContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card, { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { DateInput, Field, FileInput, Select, Textarea } from '../../components/ui/Field.jsx';
import HoursList from '../../components/ui/HoursList.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { Toolbar } from '../../components/ui/Notice.jsx';
import { api } from '../../lib/api.js';
import { byName } from '../../lib/employees.js';
import { addDays, mondayOf } from '../../lib/dates.js';
import { fmtDate, todayDate } from '../../lib/format.js';
import { HEAVY_HOURS, WEEKLY_LIMIT } from '../../lib/overview.js';
import { compare, daysIn, periodEnd, periodKind, previousPeriod, readPeriod } from '../../lib/overtime.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import Report, { trend } from './Report.jsx';

const HISTORY = 6; // số kỳ gần nhất đưa vào báo cáo
const label = (p) => `${periodKind(p)} ${fmtDate(p.start)} – ${fmtDate(periodEnd(p))}`;

export default function OvertimePage({ active }) {
  const { data } = useData();
  const { openDetail } = useUi();
  const { manageUsers: superadmin } = useCan('overtime');
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const [periodId, setPeriodId] = useState('');
  const [text, setText] = useState('');
  const status = useMessage();
  const [range, setRange] = useState(() => { const from = mondayOf(todayDate()); return { from, to: addDays(from, 6) }; });

  const call = useCallback(async (options) => {
    try {
      const next = await api('/api/overtime', options);
      setState(next);
      setError('');
      return next;
    } catch (e) {
      setError(e.message);
      return null;
    }
  }, []);
  useEffect(() => { if (active) call(); }, [active, call]);
  if (!active) return null;

  const periods = state?.periods || [];
  const period = periods.find((p) => p.id === periodId) || periods[periods.length - 1] || null;
  const previous = period && previousPeriod(periods, period);
  // mốc giờ tính theo số ngày của kỳ: 7 ngày = 38 giờ, 14 ngày = 76 giờ
  const share = period ? daysIn(period) / 7 : 1;
  const limit = Math.round(WEEKLY_LIMIT * share * 10) / 10;
  const flagged = (state?.flags || []).slice().sort((a, b) => a.staff.localeCompare(b.staff, 'vi'));
  const rows = flagged.map((f) => ({ name: f.staff, flag: f, employee: data.employees.find((e) => e.userName === f.staff), comparison: compare(period, previous, f.staff) }));
  // người được flag luôn hiện (kể cả 0 giờ); thêm những người khác từ mốc giờ trở lên
  const isFlagged = new Set(flagged.map((f) => f.staff));
  const from = Math.round(HEAVY_HOURS * share * 10) / 10;
  const listed = period ? [
    ...rows.map((r) => ({ employee: r.employee || { userName: r.name }, hours: r.comparison.now, mark: '⚑' })),
    ...data.employees.filter((e) => !isFlagged.has(e.userName) && (period.hours[e.userName] || 0) >= from)
      .map((employee) => ({ employee, hours: period.hours[employee.userName] })),
  ].sort((x, y) => y.hours - x.hours) : [];
  const history = period ? periods.filter((p) => daysIn(p) === daysIn(period) && p.start <= period.start).slice(-HISTORY) : [];
  const setFlag = (staff, on) => call({ method: 'PUT', body: { staff, flagged: on } });

  const load = async (ev) => {
    const input = ev.target;
    if (input.files[0]) setText(await input.files[0].text());
    input.value = '';
  };
  const runImport = async () => {
    try {
      const { unmatched, outside, ...next } = readPeriod(data.employees, text, range.from, range.to);
      if (!Object.keys(next.hours).length) return status.error('None of the names in this data match a staff member.');
      if (periods.some((p) => p.id === `${next.start}_${next.end}`) && !window.confirm(`Replace the data of ${label(next)}?`)) return undefined;
      if (!await call({ method: 'POST', body: next })) return undefined;
      setPeriodId(`${next.start}_${next.end}`);
      setText('');
      return status.ok(`Imported ${label(next)}: ${Object.keys(next.hours).length} staff${outside ? ` · ${outside} shift(s) outside the dates ignored` : ''}${unmatched.length ? ` · not in staff list: ${unmatched.join(', ')}` : ''}.`);
    } catch (e) {
      return status.error(e.message);
    }
  };

  const columns = [
    { header: 'Staff member', cell: (r) => (r.employee
      ? <button type="button" onClick={() => openDetail(r.employee, 'calendar')} className="font-semibold hover:text-brand-text hover:underline">{r.name}</button>
      : <strong>{r.name}</strong>) },
    { header: previous ? 'Previous' : 'Previous (none)', cell: (r) => (r.comparison.before === null ? '—' : `${r.comparison.before} h`) },
    { header: 'This period', cell: (r) => <span className="inline-flex items-center gap-2">{period ? `${r.comparison.now} h` : '—'}{r.comparison.now > limit && <Badge tone="warn">over {limit} h</Badge>}</span> },
    { header: 'Change', cell: (r) => <span className={r.comparison.change > 0 ? 'font-semibold text-bad' : r.comparison.change < 0 ? 'font-semibold text-ok' : 'text-muted'}>{trend(r.comparison)}</span> },
    { header: 'Flagged by', cell: (r) => r.flag.by },
    { header: 'Actions', cell: (r) => <IconButton icon="cancel" label={`Remove flag from ${r.name}`} onClick={() => setFlag(r.name, false)} /> },
  ];

  return (
    <>
      <Toolbar>
        <h2>Overtime flags</h2>
        <div className="flex flex-wrap items-center gap-3">
          {period && <Select aria-label="Period" value={period.id} onChange={(e) => setPeriodId(e.target.value)} options={periods.slice().reverse().map((p) => [p.id, label(p)])} />}
          <Button variant="primary" disabled={!period || !rows.length} onClick={() => window.print()}>Export report (PDF)</Button>
        </div>
      </Toolbar>
      {error && <p role="alert" className="mb-3 rounded-lg bg-bad/10 px-3 py-2 text-[13px] text-bad">{error}</p>}

      {/* đóng sẵn; bấm tiêu đề để mở */}
      <details className="group mb-4 rounded-2xl border border-line bg-surface">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-90">▸</span>
          <h2>Flagged staff ({rows.length})</h2>
        </summary>
        <div className="border-t border-line px-5 py-4">
        <div className="mb-3 max-w-xs">
          <Select aria-label="Flag a staff member" value="" placeholder="+ Flag a staff member…" onChange={(e) => setFlag(e.target.value, true)}
            options={data.employees.filter((e) => !flagged.some((f) => f.staff === e.userName)).sort(byName).map((e) => [e.userName, e.userName])} />
        </div>
        {rows.length ? <DataTable columns={columns} rows={rows} rowKey={(r) => r.name} />
          : <p className="text-[13px] text-muted">{state ? 'Nobody is flagged yet.' : 'Loading…'}</p>}
        </div>
      </details>

      {period ? (
        <Card title={`Hours this ${({ 7: 'week', 14: 'fortnight' })[daysIn(period)] || 'period'} (${listed.length})`}>
          <p className="mb-3 text-[13px] text-muted">{label(period)} · imported by {period.by}. All flagged staff (⚑), plus others with {from} h or more; the line marks {limit} h.</p>
          <HoursList rows={listed} limit={limit} open={(e) => openDetail(e, 'calendar')} empty={`Nobody is flagged and nobody has ${from} h or more.`} />
          {superadmin && (
            <Button variant="danger" size="sm" className="mt-3" onClick={() => { if (window.confirm(`Delete the data of ${label(period)}?`)) call({ method: 'DELETE', body: { id: period.id } }); }}>
              Delete this period
            </Button>
          )}
        </Card>
      ) : state && <Empty>No period imported yet.{superadmin ? ' Import one below.' : ' Ask the super admin to import one.'}</Empty>}

      {superadmin && (
        <Card title="Import hours">
          <p className="mb-2.5 text-[13px] text-muted">Choose the dates, then paste the shift data (JSON or CSV). Only shifts in those dates are counted. It is kept as history for this page only; the roster is not changed.</p>
          <div className="mb-2.5 flex flex-wrap items-end gap-3">
            <Field label="From"><DateInput required value={range.from} onChange={(e) => setRange((r) => ({ from: e.target.value, to: r.to < e.target.value ? e.target.value : r.to }))} /></Field>
            <Field label="To"><DateInput required min={range.from} value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} /></Field>
            <span className="pb-2.5 text-[13px] text-muted">{daysIn({ start: range.from, end: range.to })} day(s)</span>
          </div>
          <Textarea aria-label="Shift data" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex flex-wrap items-center gap-3">
            <FileInput onChange={load} />
            <Button variant="primary" disabled={!text.trim()} onClick={runImport}>Import</Button>
          </div>
          <Message message={status.message} />
        </Card>
      )}

      {period && <Report period={period} previous={previous} history={history} rows={rows} limit={limit} />}
    </>
  );
}
