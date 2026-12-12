import { useState } from 'react';
import LeaveLinks from './LeaveLinks.jsx';
import Button from '../../components/ui/Button.jsx';
import { DateInput, Field, FormRow, Input, Select } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { addDays, mondayOf, weekdayOf } from '../../lib/dates.js';
import { DAYS, fmtDate, todayDate } from '../../lib/format.js';
import { isWorkingDay } from '../../lib/nswHolidays.js';
import { TASKS, addLog, emailsOf, isDayOff, pointsOf } from '../../lib/workload.js';
import { useData } from '../../state/DataContext.jsx';

const MAX_ROWS = 31;
const EMPTY = { standard: '', staffing: '', leaveLinks: [] };

// Mỗi ngày làm việc của người đó trong khoảng; chọn đúng 1 ngày thì cho nhập cả ngày nghỉ
function datesFor(member, from, to) {
  if (from && from === to) return [from];
  const dates = [];
  for (let d = from; d && d <= to && dates.length < MAX_ROWS; d = addDays(d, 1)) {
    if (isWorkingDay(d) && !(member && isDayOff(member, d))) dates.push(d);
  }
  return dates;
}

export default function LogForm({ onSaved }) {
  const { data, commit } = useData();
  const status = useMessage();
  const [memberId, setMemberId] = useState('') // không chọn sẵn ai;
  const [from, setFrom] = useState(() => mondayOf(todayDate()));
  const [to, setTo] = useState(todayDate);
  const [rows, setRows] = useState({}); // theo ngày, giữ lại khi đổi khoảng

  const dates = datesFor(data.teamMembers.find((m) => m.id === memberId), from, to);
  const filled = dates.map((date) => ({ ...EMPTY, ...rows[date], date })).filter((r) => emailsOf(r));
  const links = filled.flatMap((r) => r.leaveLinks);
  const change = (date, patch) => setRows((old) => ({ ...old, [date]: { ...EMPTY, ...old[date], ...patch } }));

  const submit = (ev) => {
    ev.preventDefault();
    if (!memberId) return status.error('Choose who these emails belong to.');
    if (!filled.length) return status.error('Enter at least one email.');
    const stamp = Date.now();
    const logs = filled.reduce((all, row) => addLog(all, {
      ...row, memberId, id: `log-${stamp}-${row.date}`,
      ...Object.fromEntries(TASKS.map((t) => [t.id, t.id === 'leave' ? row.leaveLinks.length : Number(row[t.id]) || 0])),
    }), data.emailLogs);
    if (commit({ emailLogs: logs })) onSaved();
  };

  return (
    <FormRow onSubmit={submit}>
      <Field label="Who"><Select required placeholder="Select who…" value={memberId} onChange={(e) => setMemberId(e.target.value)} options={data.teamMembers.map((m) => [m.id, m.name])} /></Field>
      <Field label="From date"><DateInput required value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
      <Field label="To date"><DateInput required min={from} value={to} onChange={(e) => setTo(e.target.value)} /></Field>
      <p className="basis-full text-[13px] text-muted">
        One row per working day (up to {MAX_ROWS}); empty rows are skipped. Leave tasks are one email per staff leave.
      </p>
      <div className="max-h-[45vh] basis-full divide-y divide-line overflow-y-auto border-y border-line">
        {dates.map((date) => {
          const row = { ...EMPTY, ...rows[date] };
          const day = `${DAYS[weekdayOf(date)].slice(0, 3)} ${fmtDate(date)}`;
          return (
            <div key={date} className="flex flex-wrap items-end gap-3 py-2.5">
              <span className="w-32 self-center text-[13px] font-medium">{day}</span>
              {TASKS.filter((t) => t.id !== 'leave').map((t) => (
                <Field key={t.id} label={`${t.label} (${t.points} pt)`}>
                  <Input type="number" min="0" step="1" className="w-28" aria-label={`${t.label} ${day}`}
                    value={row[t.id]} onChange={(e) => change(date, { [t.id]: e.target.value })} />
                </Field>
              ))}
              <div className="flex min-w-52 flex-1 flex-col gap-1.5 text-xs font-medium text-muted">
                Leave (2 pt)
                <LeaveLinks value={row} taken={links} onChange={({ leaveLinks }) => change(date, { leaveLinks })} />
              </div>
            </div>
          );
        })}
        {!dates.length && <p className="py-3 text-[13px] text-muted">No working days in this range.</p>}
      </div>
      <p className="basis-full text-[13px] text-muted">
        {filled.length} day(s) · {filled.reduce((n, r) => n + emailsOf(r), 0)} emails · {filled.reduce((n, r) => n + pointsOf(r), 0)} points.
        Numbers for a date that already has an entry are added to it.
      </p>
      <Button type="submit" variant="primary">Save</Button>
      <Message message={status.message} />
    </FormRow>
  );
}
