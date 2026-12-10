import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { Field, FormRow, Input, Select } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { sortedNames } from '../../lib/employees.js';
import { mergeHolidays } from '../../lib/merge.js';
import { useData } from '../../state/DataContext.jsx';

export default function LeaveForm({ onSaved }) {
  const { data, commit } = useData();
  const error = useMessage();
  const [form, setForm] = useState({ name: '', startDate: '', endDate: '' });
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  const names = sortedNames(data.employees);
  const name = names.includes(form.name) ? form.name : names[0] || '';

  const submit = (ev) => {
    ev.preventDefault();
    if (form.endDate < form.startDate) return error.error('The end date must not be before the start date.');
    if (commit({ holidays: mergeHolidays(data.holidays, [{ ...form, name }]).list })) onSaved();
  };

  return (
    <FormRow onSubmit={submit}>
      <Field label="Staff member"><Select required {...bind('name')} value={name} options={names.map((n) => [n, n])} /></Field>
      <Field label="From date"><Input type="date" required {...bind('startDate')} /></Field>
      <Field label="To date"><Input type="date" required {...bind('endDate')} /></Field>
      <Button type="submit" variant="primary">Add leave</Button>
      <Message message={error.message} />
    </FormRow>
  );
}
