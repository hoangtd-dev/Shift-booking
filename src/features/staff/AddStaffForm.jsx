import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { Field, FormRow, Input, Select } from '../../components/ui/Field.jsx';
import Message from '../../components/ui/Message.jsx';
import ToggleGroup from '../../components/ui/ToggleGroup.jsx';
import { CLIENT_TYPES, SERVICE_TYPES, GENDER_OPTIONS, LANGUAGES, PERFORMANCE_OPTIONS, TYPE_OPTIONS } from '../../lib/format.js';
import { normName } from '../../lib/names.js';
import { useData } from '../../state/DataContext.jsx';

const EMPTY = { firstName: '', lastName: '', gender: 'female', employmentType: 'casual', performance: '', clientTypes: [], serviceTypes: [], languages: [] };

export default function AddStaffForm({ status, onDone }) {
  const { data, commit } = useData();
  const [form, setForm] = useState(EMPTY);
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const submit = (ev) => {
    ev.preventDefault();
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const userName = `${firstName} ${lastName}`.trim();
    if (!firstName || !lastName) return;
    if (data.employees.some((e) => normName(e.userName) === normName(userName))) {
      status.error(`${userName} is already in the list.`);
      return;
    }
    const { performance, ...rest } = form;
    const employee = { userId: null, ...rest, ...(performance && { performance }), userName, firstName, lastName };
    if (commit({ employees: [...data.employees, employee] })) {
      status.ok(`Added ${userName}.`);
      onDone();
    }
  };

  return (
      <FormRow onSubmit={submit}>
        <Field label="First name"><Input required {...bind('firstName')} /></Field>
        <Field label="Last name"><Input required {...bind('lastName')} /></Field>
        <Field label="Gender"><Select options={GENDER_OPTIONS} {...bind('gender')} /></Field>
        <Field label="Contract"><Select options={TYPE_OPTIONS} {...bind('employmentType')} /></Field>
        <Field label="Performance"><Select options={[['', 'Not rated'], ...PERFORMANCE_OPTIONS]} {...bind('performance')} /></Field>
        <ToggleGroup legend="Client type" variant="pill" options={CLIENT_TYPES.map((t) => [t, t])}
          selected={form.clientTypes} onChange={(clientTypes) => setForm({ ...form, clientTypes })} />
        <ToggleGroup legend="Service type" variant="pill" options={SERVICE_TYPES.map((t) => [t, t])}
          selected={form.serviceTypes} onChange={(serviceTypes) => setForm({ ...form, serviceTypes })} />
        <ToggleGroup legend="Languages" variant="pill" options={LANGUAGES.map((l) => [l, l])}
          selected={form.languages} onChange={(languages) => setForm({ ...form, languages })} />
        <Button type="submit" variant="primary">Add staff</Button>
        <Message message={status.message} />
      </FormRow>
  );
}
