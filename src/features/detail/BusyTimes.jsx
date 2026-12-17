import { useState } from 'react';
import { useCan } from '../../auth/SessionContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { DAYS } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';
import BusyForm from './BusyForm.jsx';

const busyText = (u) => (u.start === '00:00' && u.end === '00:00' ? 'All day'
  : `${u.start} - ${u.end}${u.end <= u.start && u.end !== '00:00' ? ' (next day)' : ''}`);

/* Mỗi thứ một dòng: tên thứ, các giờ bận, nút sửa / xoá. */
export default function BusyTimes({ employee }) {
  const { data, commit } = useData();
  const status = useMessage();
  const [form, setForm] = useState(null); // null = đóng; { day: null } = thêm; { day: 0..6 } = sửa ngày đó
  const { edit, remove } = useCan('staff');
  const all = employee.unavailable || [];
  const ofDay = (day) => all.filter((u) => u.day === day).sort((a, b) => a.start.localeCompare(b.start));

  const save = (unavailable, text) => {
    const ok = commit({ employees: data.employees.map((e) => (e === employee ? { ...e, unavailable } : e)) });
    if (ok) status.ok(text);
    return ok;
  };
  // trả về chuỗi lỗi nếu không lưu được
  const submit = ({ days, ranges, replace }) => {
    if (replace && form.day === null && !remove && days.some((d) => ofDay(d).length)) return 'Some of these days already have busy times. Only an admin can replace them.';
    const same = (u, r) => u.start === r.start && u.end === r.end;
    // thêm mới: cùng thứ và giờ thì ghi đè, không thêm trùng
    const kept = all.filter((u) => !(days.includes(u.day) && (replace || ranges.some((r) => same(u, r)))));
    const added = days.flatMap((day) => ranges.map((r) => ({ day, ...r })));
    if (save(kept.concat(added), `Saved busy time for ${employee.userName}.`)) setForm(null);
    return '';
  };
  const clear = async (day) => {
    if (await confirmDialog({ title: 'Delete busy time?', message: `Delete all busy times on ${DAYS[day]}?` })) save(all.filter((u) => u.day !== day), 'Busy time deleted.');
  };

  return (
    <>
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
        <h2>Personal busy times</h2>
        {edit && <Button variant="primary" onClick={() => { status.clear(); setForm({ day: null }); }}>＋ Add busy time</Button>}
      </div>
      <Message message={status.message} />

      <ul className="mb-4 divide-y divide-line rounded-2xl border border-line bg-surface">
        {DAYS.map((name, day) => {
          const list = ofDay(day);
          return (
            <li key={name} className="flex items-center gap-4 px-4 py-2.5">
              <strong title={name} className="w-10 shrink-0">{name.slice(0, 3)}</strong>
              <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                {list.length
                  ? list.map((u, i) => <Badge key={i} tone="bad" className="whitespace-nowrap tabular-nums">{busyText(u)}</Badge>)
                  : <span className="text-[13px] text-muted">Free</span>}
              </div>
              <div className="flex w-18 shrink-0 justify-end gap-1.5">
                {edit && <IconButton icon="edit" label={`Edit ${name}`} variant="ghost" onClick={() => { status.clear(); setForm({ day }); }} />}
                {remove && list.length > 0 && <IconButton icon="delete" label={`Delete busy times on ${name}`} variant="ghost" className="hover:text-bad!" onClick={() => clear(day)} />}
              </div>
            </li>
          );
        })}
      </ul>

      {form && (
        <Modal title={form.day === null ? 'Add busy time' : `Edit busy time: ${DAYS[form.day]}`} onClose={() => setForm(null)}>
          <BusyForm day={form.day} entries={form.day === null ? [] : ofDay(form.day)} canRemove={remove} onSave={submit} onCancel={() => setForm(null)} />
        </Modal>
      )}
    </>
  );
}
