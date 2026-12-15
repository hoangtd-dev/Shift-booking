import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { useCan } from '../../auth/SessionContext.jsx';
import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Checkbox, Field, FormRow, Input, TimeInput } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import ToggleGroup from '../../components/ui/ToggleGroup.jsx';
import { DAYS } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';

const EMPTY = { days: [], start: '', end: '', all: false, note: '' };
const busyText = (u) => (u.start === '00:00' && u.end === '00:00' ? 'All day'
  : `${u.start} - ${u.end}${u.end <= u.start ? ' (next day)' : ''}`);

export default function BusyTimes({ employee }) {
  const { data, commit } = useData();
  const [form, setForm] = useState(EMPTY);
  const status = useMessage();
  const [open, setOpen] = useState(false);
  const { edit, remove } = useCan('staff');
  const change = (changes) => setForm({ ...form, ...changes });

  const save = (unavailable, text) => {
    const ok = commit({ employees: data.employees.map((e) => (e === employee ? { ...e, unavailable } : e)) });
    if (ok) status.ok(text);
    return ok;
  };
  const submit = (ev) => {
    ev.preventDefault();
    const { days, start, end } = form;
    if (!days.length) return status.error('Select at least one day.');
    const note = form.note.trim();
    // cùng thứ và giờ thì ghi đè, không thêm trùng
    const kept = (employee.unavailable || []).filter((u) => !(days.includes(u.day) && u.start === start && u.end === end));
    if (save(kept.concat(days.map((day) => ({ day, start, end, note }))), `Added busy time for ${employee.userName}.`)) {
      setOpen(false);
    }
  };

  const list = [...(employee.unavailable || [])].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
  const columns = [
    { header: 'Day', cell: (u) => <strong>{DAYS[u.day]}</strong> },
    { header: 'Busy time', cell: busyText },
    { header: 'Note', cell: (u) => u.note || '—' },
    {
      header: 'Actions',
      cell: (u) => (
        <IconButton icon="delete" label="Delete busy time" variant="danger" onClick={async () => {
          if (await confirmDialog({ title: 'Delete busy time?', message: `Delete busy time ${DAYS[u.day]} ${busyText(u)}?` })) save(employee.unavailable.filter((x) => x !== u), 'Busy time deleted.');
        }} />
      ),
    },
  ];

  return (
    <>
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
        <h2>Personal busy times</h2>
        {edit && <Button variant="primary" onClick={() => { setForm(EMPTY); status.clear(); setOpen(true); }}>＋ Add busy time</Button>}
      </div>
      {!open && <Message message={status.message} />}
      {open && (
        <Modal title="Add busy time" onClose={() => setOpen(false)}>
        <FormRow onSubmit={submit}>
          <ToggleGroup required legend="Busy on" className="basis-full" options={DAYS.map((d, i) => [i, d])}
            selected={form.days} onChange={(days) => change({ days })} />
          <Field label="From"><TimeInput required readOnly={form.all} value={form.start} onChange={(e) => change({ start: e.target.value })} /></Field>
          <Field label="To"><TimeInput required readOnly={form.all} value={form.end} onChange={(e) => change({ end: e.target.value })} /></Field>
          <Checkbox label="All day" checked={form.all} onChange={(all) => change({ all, start: all ? '00:00' : '', end: all ? '00:00' : '' })} />
          <Field label="Note"><Input value={form.note} onChange={(e) => change({ note: e.target.value })} /></Field>
          <Button type="submit" variant="primary">Add busy time</Button>
          <Message message={status.message} />
        </FormRow>
        </Modal>
      )}
      {list.length
        ? <DataTable columns={remove ? columns : columns.slice(0, -1)} rows={list} rowKey={(u, i) => `${u.day}-${u.start}-${u.end}-${i}`} />
        : <Empty>{employee.userName} has no personal busy times.</Empty>}
    </>
  );
}
