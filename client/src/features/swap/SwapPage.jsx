import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Checkbox, Field, FormRow, Input, Select } from '../../components/ui/Field.jsx';
import { Warning } from '../../components/ui/Notice.jsx';
import { minutes, toMinutes } from '../../lib/dates.js';
import { shiftOwnedBy, sortedNames } from '../../lib/employees.js';
import { GENDER_OPTIONS, dayOf, hoursText, inWeek, suburb, timeRange } from '../../lib/format.js';
import { projectWeek, withoutLeave } from '../../lib/recurrence.js';
import { suggestReplacements } from '../../lib/replacement.js';
import { isCancelled } from '../../lib/shifts.js';
import { geo } from '../../lib/sydney.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import SwapResults from './SwapResults.jsx';

const idOf = (s) => `${s.id}|${s.originalShiftStart}`;

export default function SwapPage() {
  const { data } = useData();
  const { week, pickWeek } = useUi();
  const [form, setForm] = useState({ who: '', shift: '', gender: '', flex: false, from: '', to: '' });
  const [outcome, setOutcome] = useState(null);

  const names = sortedNames(data.employees);
  const who = names.includes(form.who) ? form.who : names[0] || '';
  const employee = data.employees.find((e) => e.userName === who);
  const shifts = employee ? withoutLeave(data, projectWeek(data.shifts, week))
    .filter((s) => inWeek(s, week) && !isCancelled(s)).filter(shiftOwnedBy(data.employees, employee)) : [];
  const shift = shifts.find((s) => idOf(s) === form.shift) || shifts[0];
  const change = (changes) => { setForm({ ...form, ...changes }); setOutcome(null); };
  // dữ liệu hoặc tuần đổi thì gợi ý cũ không còn đúng
  const current = outcome && outcome.data === data && outcome.week === week ? outcome : null;

  const submit = (ev) => {
    ev.preventDefault();
    if (!shift) return;
    let range = null;
    if (form.flex) {
      range = { from: form.from, to: form.to };
      const length = minutes(shift.originalShiftEnd) - minutes(shift.originalShiftStart);
      if (!range.from || !range.to || toMinutes(range.to) - toMinutes(range.from) < length) {
        setOutcome({ data, week, error: `Khung giờ linh hoạt phải đủ chứa ca dài ${hoursText(length / 60)} trong cùng ngày.` });
        return;
      }
    }
    setOutcome({ data, week, shift, result: suggestReplacements(data, shift, { window: range, gender: form.gender, geo }) });
  };

  return (
    <>
      <Card title="Gợi ý người thay ca">
        <FormRow onSubmit={submit}>
          <Field label="Nhân viên hiện tại"><Select required value={who} options={names.map((n) => [n, n])} onChange={(e) => change({ who: e.target.value })} /></Field>
          <Field label="Tuần"><Input type="date" required value={week} onChange={(e) => pickWeek(e.target.value)} /></Field>
          <Field label="Ca cần thay">
            <Select required value={shift ? idOf(shift) : ''} onChange={(e) => change({ shift: e.target.value })}
              options={shifts.length
                ? shifts.map((s) => [idOf(s), `${dayOf(s)} ${timeRange(s)} · ${suburb(s.eventScheduleAddress)}`])
                : [['', 'Không có ca trong tuần này']]} />
          </Field>
          <Field label="Giới tính"><Select value={form.gender} options={[['', 'Tất cả'], ...GENDER_OPTIONS]} onChange={(e) => change({ gender: e.target.value })} /></Field>
          <Checkbox label="Khách cho đổi giờ" checked={form.flex} onChange={(flex) => change({ flex })} />
          {form.flex && (
            <>
              <Field label="Sớm nhất bắt đầu"><Input type="time" value={form.from} onChange={(e) => change({ from: e.target.value })} /></Field>
              <Field label="Muộn nhất kết thúc"><Input type="time" value={form.to} onChange={(e) => change({ to: e.target.value })} /></Field>
            </>
          )}
          <Button type="submit" variant="primary">Gợi ý</Button>
        </FormRow>
      </Card>
      {current?.error && <Warning>{current.error}</Warning>}
      {current?.result && <SwapResults result={current.result} shift={current.shift} />}
    </>
  );
}
