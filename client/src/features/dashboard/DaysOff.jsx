import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { Field, FormRow, Input } from '../../components/ui/Field.jsx';
import { fmtDate } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';

export default function DaysOff({ member }) {
  const { data, commit } = useData();
  const [form, setForm] = useState({ from: '', to: '' });
  const save = (daysOff) => commit({ teamMembers: data.teamMembers.map((m) => (m.id === member.id ? { ...m, daysOff } : m)) });
  const list = member.daysOff || [];

  const add = (ev) => {
    ev.preventDefault();
    const to = form.to || form.from; // một ngày thì chỉ cần chọn "Day off from"
    if (to < form.from) return;
    if (save([...list, { from: form.from, to }].sort((a, b) => a.from.localeCompare(b.from)))) setForm({ from: '', to: '' });
  };

  return (
    <details>
      <summary className="text-[13px] text-muted">Days off ({list.length})</summary>
      <FormRow onSubmit={add} className="my-2">
        <Field label="Day off from"><Input type="date" required value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} /></Field>
        <Field label="To (optional)"><Input type="date" min={form.from} value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} /></Field>
        <Button type="submit">Add day off</Button>
      </FormRow>
      {list.map((d, i) => (
        <div key={`${d.from}-${d.to}-${i}`} className="flex items-center justify-between py-1 text-[13px]">
          {fmtDate(d.from)}{d.to !== d.from && ` - ${fmtDate(d.to)}`}
          <Button size="sm" variant="danger" onClick={() => save(list.filter((x) => x !== d))}>Remove</Button>
        </div>
      ))}
    </details>
  );
}
