import { useCallback, useState } from 'react';
import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import { useCan } from '../../auth/SessionContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import CopyButton from '../../components/ui/CopyButton.jsx';
import Card, { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Field, FileInput, Select, Textarea } from '../../components/ui/Field.jsx';
import HoursList from '../../components/ui/HoursList.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { Toolbar } from '../../components/ui/Notice.jsx';
import { byName } from '../../lib/employees.js';
import { addDays } from '../../lib/dates.js';
import { buildMatcher } from '../../lib/names.js';
import { fmtDate, isExternal, todayDate } from '../../lib/format.js';
import { HEAVY_HOURS, WEEKLY_LIMIT } from '../../lib/overview.js';
import { compare, daysIn, fortnightHours, periodEnd, periodKind, periodView, previousPeriod, readPeriod } from '../../lib/overtime.js';
import { cycleStart, overtimePay, payOf } from '../../lib/payroll.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import PayChart from './PayChart.jsx';
import Report, { trend } from './Report.jsx';

const money = (n) => n.toLocaleString('en-AU', { style: 'currency', currency: 'AUD' });
const HISTORY = 6; // số kỳ gần nhất đưa vào báo cáo
const FIRST_DATE = '2026-01-01'; // import và biểu đồ tính từ kỳ chứa ngày này
const label = (p) => `${periodKind(p)} ${fmtDate(p.start)} – ${fmtDate(periodEnd(p))}`;

export default function OvertimePage({ active }) {
  const { data, settings, overtime: state, updateOvertime } = useData();
  const pay = payOf(settings.shared);
  const { openDetail } = useUi();
  const { manageUsers: superadmin } = useCan('overtime');
  const [error, setError] = useState('');
  const [periodId, setPeriodId] = useState('');
  const [text, setText] = useState('');
  const status = useMessage();
  const [cycle, setCycle] = useState(''); // kỳ payroll sẽ import; '' = kỳ đang diễn ra
  const [view, setView] = useState('all'); // xem cả fortnight, tuần 1 hoặc tuần 2
  const [both, setBoth] = useState(false); // kỳ 1 tuần: xem cả fortnight chứa tuần đó

  const thisCycle = cycleStart(todayDate(), pay.payrollStart);
  // mọi kỳ từ tháng 1/2026 đến kỳ sau, mới nhất trước
  const firstCycle = cycleStart(FIRST_DATE, pay.payrollStart);
  const starts = [];
  for (let start = addDays(thisCycle, 14); start >= firstCycle; start = addDays(start, -14)) starts.push(start);
  const cycles = starts.map((start) => [start, `${fmtDate(start)} – ${fmtDate(addDays(start, 13))}`]);
  const call = useCallback(async (options) => {
    try {
      const next = await updateOvertime(options);
      setError('');
      return next;
    } catch (e) {
      setError(e.message);
      return null;
    }
  }, [updateOvertime]);
  if (!active) return null;

  const periods = state?.periods || [];
  const period = periods.find((p) => p.id === periodId) || periods[periods.length - 1] || null;
  const previous = period && previousPeriod(periods, period);
  // phần đang xem của kỳ; mốc giờ tính theo số ngày: 7 ngày = 38 giờ, 14 ngày = 76 giờ
  const split = period?.weeks?.length === 2;
  const single = !!period && daysIn(period) === 7;
  const pair = single && both ? fortnightHours(periods, cycleStart(period.start, pay.payrollStart)) : null;
  const part = period && (pair ? { hours: pair.hours, overtime: {}, days: 14 } : periodView(period, split ? view : 'all'));
  const share = part ? part.days / 7 : 1;
  const limit = Math.round(WEEKLY_LIMIT * share * 10) / 10;
  const fullLimit = period ? Math.round(WEEKLY_LIMIT * daysIn(period) / 7 * 10) / 10 : limit;
  const flagged = (state?.flags || []).slice().sort((a, b) => a.staff.localeCompare(b.staff, 'vi'));
  const rows = flagged.map((f) => ({ name: f.staff, flag: f, employee: data.employees.find((e) => e.userName === f.staff), comparison: compare(period, previous, f.staff) }));
  // người được flag luôn hiện (kể cả 0 giờ); thêm những người khác từ mốc giờ trở lên
  const isFlagged = new Set(flagged.map((f) => f.staff));
  const from = Math.round(HEAVY_HOURS * share * 10) / 10;
  const listed = period ? [
    ...rows.map((r) => ({ employee: r.employee || { userName: r.name }, hours: part.hours[r.name] || 0, mark: '⚑' })),
    ...data.employees.filter((e) => !isFlagged.has(e.userName) && (part.hours[e.userName] || 0) >= from)
      .map((employee) => ({ employee, hours: part.hours[employee.userName] })),
  ].sort((x, y) => y.hours - x.hours) : [];
  // ai có nghỉ phép chạm vào khoảng ngày [start, end]
  const match = buildMatcher(data.employees);
  const onLeave = (start, end) => new Set(data.holidays.filter((h) => h.startDate <= end && h.endDate >= start).flatMap((h) => match(h.name).map((e) => e.userName)));
  // bảng flag: cả kỳ đang chọn (chưa import thì kỳ payroll hiện tại); danh sách giờ: đúng phần đang xem
  const periodStart = period?.start || thisCycle;
  const leaveInPeriod = onLeave(periodStart, period ? periodEnd(period) : addDays(periodStart, 13));
  const shownStart = pair ? cycleStart(periodStart, pay.payrollStart) : addDays(periodStart, split && view === 1 ? 7 : 0);
  const leaveShown = onLeave(shownStart, addDays(shownStart, (part?.days || 14) - 1));
  // tiền phải trả cho overtime (người thuê ngoài không tính)
  const costsOf = (overtime) => Object.entries(overtime).flatMap(([name, counts]) => {
    const employee = data.employees.find((e) => e.userName === name);
    if (!employee) return [];
    return [{ name, employee, counts, amount: overtimePay(counts, pay), external: isExternal(employee) }];
  }).sort((a, b) => b.amount - a.amount);
  const sum = (list) => list.reduce((n, r) => n + r.amount, 0);
  const costs = part ? costsOf(part.overtime) : [];
  const totalCost = sum(costs);
  // biểu đồ: mọi kỳ đến hiện tại (và các kỳ đã import), cũ trước
  const imported = new Map(periods.filter((p) => p.weeks?.length === 2).map((p) => [p.start, p]));
  const bars = [...new Set([...starts.filter((start) => start <= thisCycle), ...imported.keys()])].sort().map((start) => {
    const p = imported.get(start);
    return { start, end: addDays(start, 13), id: p?.id, amount: p ? sum(costsOf(periodView(p).overtime)) : null };
  });
  // tổng cả năm của kỳ đang chọn; fortnight vắt qua 2 năm tính vào năm nó kết thúc
  const year = addDays(period?.start || thisCycle, 13).slice(0, 4);
  const inYear = bars.filter((b) => b.end.startsWith(year) && b.amount !== null);
  const yearCost = inYear.reduce((n, b) => n + b.amount, 0);
  const history = period ? periods.filter((p) => daysIn(p) === daysIn(period) && p.start <= period.start).slice(-HISTORY) : [];
  const setFlag = (staff, on) => call({ method: 'PUT', body: { staff, flagged: on } });

  const load = async (ev) => {
    const input = ev.target;
    if (input.files[0]) setText(await input.files[0].text());
    input.value = '';
  };
  const runImport = async () => {
    try {
      const { unmatched, outside, ...next } = readPeriod(data.employees, text, cycle || thisCycle);
      if (!Object.keys(next.hours).length) return status.error('None of the names in this data match a staff member.');
      if (periods.some((p) => p.id === `${next.start}_${next.end}`) && !await confirmDialog({ title: 'Replace period?', message: `Replace the data of ${label(next)}?`, confirmLabel: 'Replace' })) return undefined;
      if (!await call({ method: 'POST', body: next })) return undefined;
      setPeriodId(`${next.start}_${next.end}`);
      setText('');
      return status.ok(`Imported ${label(next)}: ${Object.keys(next.hours).length} staff${outside ? ` · ${outside} shift(s) outside that fortnight ignored` : ''}${unmatched.length ? ` · not in staff list: ${unmatched.join(', ')}` : ''}.`);
    } catch (e) {
      return status.error(e.message);
    }
  };

  const columns = [
    { header: 'Staff member', cell: (r) => (
      <div className="flex items-center gap-1.5">
        {r.employee
          ? <button type="button" onClick={() => openDetail(r.employee, 'calendar')} className="font-semibold hover:text-brand-text hover:underline">{r.name}</button>
          : <strong>{r.name}</strong>}
        <CopyButton text={r.name} />
        {leaveInPeriod.has(r.name) && <Badge tone="warn">on leave</Badge>}
      </div>
    ) },
    { header: previous ? 'Previous' : 'Previous (none)', cell: (r) => (r.comparison.before === null ? '—' : `${r.comparison.before} h`) },
    { header: 'This period', cell: (r) => <span className="inline-flex items-center gap-2">{period ? `${r.comparison.now} h` : '—'}{r.comparison.now > fullLimit && <Badge tone="warn">over {fullLimit} h</Badge>}</span> },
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

      {period ? (
        <Card title={`Hours this ${({ 7: 'week', 14: 'fortnight' })[part.days] || 'period'} (${listed.length})`}>
          {split && <Segmented options={[['all', 'Fortnight'], [0, 'Week 1'], [1, 'Week 2']]} value={view} onChange={setView} />}
          {single && <Segmented options={[[false, 'Week'], [true, 'Fortnight']]} value={both} onChange={setBoth} />}
          {pair?.missing && <p className="mb-2 text-[13px] text-warn">Week of {fmtDate(pair.missing)} not imported.</p>}
          <p className="mb-3 text-[13px] text-muted">{pair ? `${fmtDate(cycleStart(period.start, pay.payrollStart))} – ${fmtDate(addDays(cycleStart(period.start, pay.payrollStart), 13))}` : `${label(period)} · imported by ${period.by}`}.</p>
          <HoursList rows={listed.map((r) => ({ ...r, leave: leaveShown.has(r.employee.userName) }))} limit={limit} open={(e) => openDetail(e, 'calendar')} empty={`Nobody is flagged and nobody has ${from} h or more.`} />
          {superadmin && (
            <Button variant="danger" size="sm" className="mt-3" onClick={async () => { if (await confirmDialog({ title: 'Delete period?', message: `Delete the data of ${label(period)}?` })) call({ method: 'DELETE', body: { id: period.id } }); }}>
              Delete this period
            </Button>
          )}
        </Card>
      ) : state && <Empty>No period imported yet.{superadmin ? ' Import one below.' : ' Ask the super admin to import one.'}</Empty>}

      {state && (
        <Card title={period ? `Overtime pay · ${money(totalCost)}` : 'Overtime pay'}>
          <p className="mb-3 flex flex-wrap items-baseline gap-x-3">
            <span className="text-muted">Total {year}</span>
            <strong className="text-2xl tabular-nums">{money(yearCost)}</strong>
            <span className="text-[13px] text-muted">{inYear.length} fortnight{inYear.length === 1 ? '' : 's'} imported</span>
          </p>
          <PayChart bars={bars} selected={period?.id} focus={period && imported.has(period.start) ? period.start : thisCycle} onSelect={setPeriodId} money={money} />
          {period && (costs.length ? (
            <DataTable rows={costs} rowKey={(r) => r.name} columns={[
              { header: 'Staff member', cell: (r) => (
                <span className="inline-flex items-center gap-2">
                  <button type="button" onClick={() => openDetail(r.employee, 'calendar')} className="font-semibold hover:text-brand-text hover:underline">{r.name}</button>
                  {r.external && <span className="text-[11px] text-muted">External TCG</span>}
                </span>) },
              { header: 'Hours ×1.5', cell: (r) => r.counts[0] },
              { header: 'Hours ×2', cell: (r) => r.counts[1] },
              { header: 'Pay', cell: (r) => money(r.amount) },
            ]} />
          ) : <p className="text-[13px] text-muted">{split ? 'No overtime.' : 'Import this period again to see overtime pay.'}</p>)}
        </Card>
      )}

      {/* đóng sẵn; bấm tiêu đề để mở */}
      <details className="group mb-4 rounded-2xl border border-line bg-surface">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-90">▸</span>
          <h2>Flagged staff ({rows.length})</h2>
        </summary>
        <div className="border-t border-line px-5 py-4">
        <div className="mb-3 max-w-xs">
          <Select searchable aria-label="Flag a staff member" value="" placeholder="+ Flag a staff member…" onChange={(e) => setFlag(e.target.value, true)}
            options={data.employees.filter((e) => !flagged.some((f) => f.staff === e.userName)).sort(byName).map((e) => [e.userName, e.userName])} />
        </div>
        {rows.length ? <DataTable columns={columns} rows={rows} rowKey={(r) => r.name} />
          : <p className="text-[13px] text-muted">{state ? 'Nobody is flagged yet.' : 'Loading…'}</p>}
        </div>
      </details>

      {superadmin && (
        <Card title="Import a fortnight">
          <div className="mb-2.5 flex flex-wrap items-end gap-3">
            <Field label="Payroll fortnight"><Select value={cycle || thisCycle} onChange={(e) => setCycle(e.target.value)} options={cycles} /></Field>
          </div>
          <Textarea aria-label="Shift data" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex flex-wrap items-center gap-3">
            <FileInput onChange={load} />
            <Button variant="primary" disabled={!text.trim()} onClick={runImport}>Import</Button>
          </div>
          <Message message={status.message} />
        </Card>
      )}

      {period && <Report period={period} previous={previous} history={history} rows={rows} limit={fullLimit} />}
    </>
  );
}
