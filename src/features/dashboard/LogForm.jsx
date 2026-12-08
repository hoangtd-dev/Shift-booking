import { useState } from 'react';
import LeaveLinks from './LeaveLinks.jsx';
import Button from '../../components/ui/Button.jsx';
import { Field, FormRow, Input, Select } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { todayDate } from '../../lib/format.js';
import { TASKS, addLog, emailsOf, pointsOf } from '../../lib/workload.js';
import { useData } from '../../state/DataContext.jsx';

export default function LogForm({ onSaved }) {
  const { data, commit } = useData();
  const status = useMessage();
  const [form, setForm] = useState({ memberId: data.teamMembers[0]?.id || '', date: todayDate(), standard: '', staffing: '', leave: 0, leaveLinks: [] });
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const submit = (ev) => {
    ev.preventDefault();
    if (!emailsOf(form)) return status.error('Enter at least one email.');
    const entry = { ...form, id: `log-${Date.now()}`, ...Object.fromEntries(TASKS.map((t) => [t.id, Number(form[t.id]) || 0])) };
    if (commit({ emailLogs: addLog(data.emailLogs, entry) })) onSaved();
  };

  return (
    <FormRow onSubmit={submit}>
      <Field label="Who"><Select {...bind('memberId')} options={data.teamMembers.map((m) => [m.id, m.name])} /></Field>
      <Field label="Date"><Input type="date" required {...bind('date')} /></Field>
      <div className="flex basis-full flex-wrap gap-3">
        {TASKS.filter((t) => t.id !== 'leave').map((t) => (
          <Field key={t.id} label={`${t.label} task (${t.points} pt)`}><Input type="number" min="0" step="1" className="w-36" {...bind(t.id)} /></Field>
        ))}
      </div>
      <div className="basis-full">
        <div className="mb-1.5 text-xs font-medium text-muted">Leave tasks (2 pt each): one email per staff leave</div>
        <LeaveLinks value={form} onChange={(leave) => setForm({ ...form, ...leave })} />
      </div>
      <p className="basis-full text-[13px] text-muted">
        {emailsOf(form)} emails · {pointsOf(form)} points. A second entry for the same person and date is added to the first.
      </p>
      <Button type="submit" variant="primary">Save</Button>
      <Message message={status.message} />
    </FormRow>
  );
}
