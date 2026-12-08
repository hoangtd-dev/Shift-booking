import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Field, FormRow, Input, Select } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { addDays } from '../../lib/dates.js';
import { sortedNames } from '../../lib/employees.js';
import { DAYS, FREQUENCY_OPTIONS } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';

export default function AddShiftForm({ onAdded }) {
  const { data, commit } = useData();
  const { week } = useUi();
  const status = useMessage();
  const [form, setForm] = useState({ who: '', day: 0, start: '', end: '', address: '', type: 'NDIS', frequency: 'weekly' });
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const names = sortedNames(data.employees);
  const who = names.includes(form.who) ? form.who : names[0] || '';

  const submit = (ev) => {
    ev.preventDefault();
    const date = addDays(week, Number(form.day));
    const { start, end } = form;
    const shift = {
      id: `manual-${Date.now()}`,
      originalShiftStart: `${date}T${start}`,
      originalShiftEnd: `${end <= start ? addDays(date, 1) : date}T${end}`,
      statusLabel: 'Published',
      clientType: form.type.trim(),
      isRecurred: true,
      frequency: form.frequency,
      eventResources: [{ userFullName: who }],
      eventScheduleAddress: form.address.trim(),
    };
    if (commit({ shifts: [...data.shifts, shift] })) {
      onAdded(who);
      status.ok(`Đã thêm ca ${start} - ${end} cho ${who}.`);
    }
  };

  return (
    <Card className="py-3.5!">
      <details>
        <summary className="text-muted hover:text-ink">＋ Thêm ca làm</summary>
        <FormRow onSubmit={submit} className="mt-3.5">
          <Field label="Nhân viên"><Select required {...bind('who')} value={who} options={names.map((n) => [n, n])} /></Field>
          <Field label="Thứ"><Select {...bind('day')} options={DAYS.map((d, i) => [i, d])} /></Field>
          <Field label="Bắt đầu"><Input type="time" required {...bind('start')} /></Field>
          <Field label="Kết thúc"><Input type="time" required {...bind('end')} /></Field>
          <Field label="Địa chỉ hoặc suburb"><Input required {...bind('address')} /></Field>
          <Field label="Loại"><Input {...bind('type')} /></Field>
          <Field label="Lặp lại"><Select {...bind('frequency')} options={FREQUENCY_OPTIONS} /></Field>
          <Button type="submit" variant="primary">Thêm ca</Button>
          <Message message={status.message} />
        </FormRow>
      </details>
    </Card>
  );
}
