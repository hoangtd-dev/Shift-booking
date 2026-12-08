import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Field, FormRow, Input, Select } from '../../components/ui/Field.jsx';
import Message from '../../components/ui/Message.jsx';
import ToggleGroup from '../../components/ui/ToggleGroup.jsx';
import { GENDER_OPTIONS, LANGUAGES, TYPE_OPTIONS } from '../../lib/format.js';
import { normName } from '../../lib/names.js';
import { useData } from '../../state/DataContext.jsx';

const EMPTY = { firstName: '', lastName: '', gender: 'female', employmentType: 'casual', languages: [] };

export default function AddStaffForm({ status }) {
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
      status.error(`${userName} đã có trong danh sách.`);
      return;
    }
    const employee = { userId: null, ...form, userName, firstName, lastName };
    if (commit({ employees: [...data.employees, employee] })) {
      status.ok(`Đã thêm ${userName}.`);
      setForm(EMPTY);
    }
  };

  return (
    <Card>
      <FormRow onSubmit={submit}>
        <Field label="Tên (first name)"><Input required {...bind('firstName')} /></Field>
        <Field label="Họ (last name)"><Input required {...bind('lastName')} /></Field>
        <Field label="Giới tính"><Select options={GENDER_OPTIONS} {...bind('gender')} /></Field>
        <Field label="Hợp đồng"><Select options={TYPE_OPTIONS} {...bind('employmentType')} /></Field>
        <ToggleGroup legend="Ngôn ngữ" variant="pill" options={LANGUAGES.map((l) => [l, l])}
          selected={form.languages} onChange={(languages) => setForm({ ...form, languages })} />
        <Button type="submit" variant="primary">Thêm nhân viên</Button>
        <Message message={status.message} />
      </FormRow>
    </Card>
  );
}
