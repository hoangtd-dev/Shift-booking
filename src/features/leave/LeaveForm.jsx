import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Field, FormRow, Input, Select } from '../../components/ui/Field.jsx';
import Message from '../../components/ui/Message.jsx';
import { sortedNames } from '../../lib/employees.js';
import { mergeHolidays } from '../../lib/merge.js';
import { buildMatcher } from '../../lib/names.js';
import { useData } from '../../state/DataContext.jsx';

export default function LeaveForm({ editing, onDone, status }) {
  const { data, commit } = useData();
  const owner = editing && buildMatcher(data.employees)(editing.name)[0];
  const [form, setForm] = useState(() => ({
    name: owner ? owner.userName : editing?.name || '',
    startDate: editing?.startDate || '',
    endDate: editing?.endDate || '',
  }));
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const names = sortedNames(data.employees).map((n) => [n, n]);
  if (editing && !owner) names.push([editing.name, `${editing.name} (không khớp nhân viên)`]);
  const name = names.some(([n]) => n === form.name) ? form.name : names[0]?.[0] || '';

  const submit = (ev) => {
    ev.preventDefault();
    const record = { ...form, name };
    if (record.endDate < record.startDate) return status.error('Ngày kết thúc phải sau ngày bắt đầu.');
    const others = data.holidays.filter((x) => x !== editing);
    if (commit({ holidays: mergeHolidays(others, [record]).list })) {
      status.ok(editing ? 'Đã lưu thay đổi.' : 'Đã thêm kỳ nghỉ.');
      setForm({ name: '', startDate: '', endDate: '' });
      onDone();
    }
  };

  return (
    <Card>
      <FormRow onSubmit={submit}>
        <Field label="Nhân viên"><Select required {...bind('name')} value={name} options={names} /></Field>
        <Field label="Từ ngày"><Input type="date" required {...bind('startDate')} /></Field>
        <Field label="Đến ngày"><Input type="date" required {...bind('endDate')} /></Field>
        <Button type="submit" variant="primary">{editing ? 'Lưu thay đổi' : 'Thêm kỳ nghỉ'}</Button>
        {editing && <Button onClick={onDone}>Hủy sửa</Button>}
        <Message message={status.message} />
      </FormRow>
    </Card>
  );
}
