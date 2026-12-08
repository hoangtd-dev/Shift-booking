import Modal from '../../components/ui/Modal.jsx';
import { useCan } from '../../auth/SessionContext.jsx';
import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Checkbox, Field, FormRow, Input } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import ToggleGroup from '../../components/ui/ToggleGroup.jsx';
import { DAYS } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';

const EMPTY = { days: [], start: '', end: '', all: false, note: '' };
const busyText = (u) => (u.start === '00:00' && u.end === '00:00' ? 'Cả ngày'
  : `${u.start} - ${u.end}${u.end <= u.start ? ' (hôm sau)' : ''}`);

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
    if (!days.length) return status.error('Hãy chọn ít nhất một thứ.');
    const note = form.note.trim();
    // cùng thứ và giờ thì ghi đè, không thêm trùng
    const kept = (employee.unavailable || []).filter((u) => !(days.includes(u.day) && u.start === start && u.end === end));
    if (save(kept.concat(days.map((day) => ({ day, start, end, note }))), `Đã thêm giờ bận cho ${employee.userName}.`)) {
      setOpen(false);
    }
  };

  const list = [...(employee.unavailable || [])].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
  const columns = [
    { header: 'Thứ', cell: (u) => <strong>{DAYS[u.day]}</strong> },
    { header: 'Giờ bận', cell: busyText },
    { header: 'Ghi chú', cell: (u) => u.note || '—' },
    {
      header: 'Thao tác',
      cell: (u) => (
        <Button size="sm" variant="danger" onClick={() => {
          if (confirm(`Xóa giờ bận ${DAYS[u.day]} ${busyText(u)}?`)) save(employee.unavailable.filter((x) => x !== u), 'Đã xóa giờ bận.');
        }}>Xóa</Button>
      ),
    },
  ];

  return (
    <>
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
        <h2>Giờ bận do việc riêng</h2>
        {edit && <Button variant="primary" onClick={() => { setForm(EMPTY); status.clear(); setOpen(true); }}>＋ Thêm giờ bận</Button>}
      </div>
      {!open && <Message message={status.message} />}
      {open && (
        <Modal title="Thêm giờ bận" onClose={() => setOpen(false)}>
        <FormRow onSubmit={submit}>
          <ToggleGroup legend="Bận vào các thứ" className="basis-full" options={DAYS.map((d, i) => [i, d])}
            selected={form.days} onChange={(days) => change({ days })} />
          <Field label="Từ giờ"><Input type="time" required readOnly={form.all} value={form.start} onChange={(e) => change({ start: e.target.value })} /></Field>
          <Field label="Đến giờ"><Input type="time" required readOnly={form.all} value={form.end} onChange={(e) => change({ end: e.target.value })} /></Field>
          <Checkbox label="Cả ngày" checked={form.all} onChange={(all) => change({ all, start: all ? '00:00' : '', end: all ? '00:00' : '' })} />
          <Field label="Ghi chú"><Input value={form.note} onChange={(e) => change({ note: e.target.value })} /></Field>
          <Button type="submit" variant="primary">Thêm giờ bận</Button>
          <Message message={status.message} />
        </FormRow>
        </Modal>
      )}
      {list.length
        ? <DataTable columns={remove ? columns : columns.slice(0, -1)} rows={list} rowKey={(u, i) => `${u.day}-${u.start}-${u.end}-${i}`} />
        : <Empty>{employee.userName} chưa có giờ bận riêng nào.</Empty>}
    </>
  );
}
