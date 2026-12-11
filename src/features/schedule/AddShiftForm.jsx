import Modal from '../../components/ui/Modal.jsx';
import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { Field, FormRow, Input, Select } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { addDays } from '../../lib/dates.js';
import { sortedNames } from '../../lib/employees.js';
import { DAYS, FREQUENCY_OPTIONS } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';

export default function AddShiftForm({ onAdded, defaultWho = '' }) {
  const [open, setOpen] = useState(false);
  const { data, commit } = useData();
  const { week } = useUi();
  const status = useMessage();
  const [form, setForm] = useState({ who: defaultWho, day: 0, start: '', end: '', address: '', type: 'NDIS', frequency: 'weekly' });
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
      setOpen(false);
      status.ok(`Added shift ${start} - ${end} for ${who}.`);
    }
  };

  return (
    <div className="mb-3.5">
      <Button variant="primary" onClick={() => { status.clear(); setOpen(true); }}>＋ Add shift</Button>
      <Message message={status.message} />
      {open && (
        <Modal title="Add shift" onClose={() => setOpen(false)}>
        <FormRow onSubmit={submit}>
          <Field label="Staff member"><Select required {...bind('who')} value={who} options={names.map((n) => [n, n])} /></Field>
          <Field label="Day"><Select {...bind('day')} options={DAYS.map((d, i) => [i, d])} /></Field>
          <Field label="Start"><Input type="time" required {...bind('start')} /></Field>
          <Field label="End"><Input type="time" required {...bind('end')} /></Field>
          <Field label="Address or suburb"><Input required {...bind('address')} /></Field>
          <Field label="Type"><Input {...bind('type')} /></Field>
          <Field label="Repeats"><Select {...bind('frequency')} options={FREQUENCY_OPTIONS} /></Field>
          <Button type="submit" variant="primary">Add shift</Button>
        </FormRow>
        </Modal>
      )}
    </div>
  );
}
