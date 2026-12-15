import { useCallback, useEffect, useState } from 'react';
import { isAdminUser, useSession } from '../../auth/SessionContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { DateInput, Field, FormRow, Select } from '../../components/ui/Field.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { api } from '../../lib/api.js';
import { byName } from '../../lib/employees.js';
import { fmtDate, todayDate, updatedWhenOf } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';

const REASONS = { 'shift-removed': ['bad', 'Shift permanently removed'], 'shift-added': ['brand', 'New shift added'] };
const empty = () => ({ staff: '', reason: '', effectiveDate: todayDate() });

/* Ticket cần xử lý. Luôn đọc / ghi thẳng server (không qua bản cache) để mọi người thấy ngay ticket của nhau.
   Ai cũng thêm / xoá được, không sửa; chỉ admin / superadmin "Mark done". Cả hai đều xoá hẳn. */
export default function Tickets({ active, open }) {
  const { data } = useData();
  const admin = isAdminUser(useSession().role);
  const [tickets, setTickets] = useState(null); // null = chưa tải
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);

  const call = useCallback(async (options) => {
    setBusy(true);
    try {
      setTickets((await api('/api/tickets', options)).tickets);
      setError('');
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  useEffect(() => { if (active) call(); }, [active, call]); // mỗi lần mở Overview thì tải lại

  const close = () => { setAdding(false); setForm(empty()); setError(''); };
  const submit = async (ev) => {
    ev.preventDefault();
    if (await call({ method: 'POST', body: form })) close();
  };
  const remove = (t, done) => {
    if (window.confirm(`${done ? 'Mark done' : 'Delete'} the ticket for ${t.staff}? It is removed permanently.`)) call({ method: 'DELETE', body: { id: t.id, done } });
  };

  const list = (tickets || []).slice().sort((a, b) => (a.effectiveDate || '').localeCompare(b.effectiveDate || '')); // hiệu lực sớm đứng trước
  return (
    <Card title={`Tickets to solve${tickets ? ` (${list.length})` : ''}`}>
      <div className="mb-2 flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => setAdding(true)}>New ticket</Button>
        <Button disabled={busy} onClick={() => call()}>Refresh</Button>
      </div>
      {error && !adding && <p role="alert" className="mb-2 text-[13px] text-bad">{error}</p>}
      {!list.length ? <p className="text-[13px] text-muted">{tickets ? 'No open tickets.' : busy ? 'Loading…' : ''}</p> : (
        <ul className="divide-y divide-line">
          {list.map((t) => {
            const [tone, label] = REASONS[t.reason] || ['neutral', t.reason];
            const employee = data.employees.find((e) => e.userName === t.staff);
            return (
              <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {employee
                      ? <button type="button" onClick={() => open(employee)} className="font-semibold hover:text-brand-text hover:underline">{t.staff}</button>
                      : <strong>{t.staff}</strong>}
                    <Badge tone={tone}>{label}</Badge>
                  </div>
                  {t.effectiveDate && <div className="text-[13px]">Effective {fmtDate(t.effectiveDate)}</div>}
                  <div className="text-xs text-muted">Created by {t.createdBy} · {updatedWhenOf({ updatedAt: t.createdAt })}</div>
                </div>
                {admin && <Button size="sm" variant="success" disabled={busy} onClick={() => remove(t, true)}>Mark done</Button>}
                <IconButton icon="delete" label={`Delete ticket for ${t.staff}`} variant="danger" disabled={busy} onClick={() => remove(t, false)} />
              </li>
            );
          })}
        </ul>
      )}
      {adding && (
        <Modal title="New ticket" onClose={close}>
          <FormRow onSubmit={submit}>
            <Field label="Staff member" className="basis-full">
              <Select required placeholder="Select staff…" value={form.staff} onChange={(e) => setForm({ ...form, staff: e.target.value })}
                options={data.employees.slice().sort(byName).map((e) => [e.userName, e.userName])} />
            </Field>
            <Field label="Reason" className="basis-full">
              <Select required placeholder="Select a reason…" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}
                options={Object.entries(REASONS).map(([id, [, label]]) => [id, label])} />
            </Field>
            <Field label="Effective date" className="basis-full">
              <DateInput required value={form.effectiveDate} onChange={(e) => setForm({ ...form, effectiveDate: e.target.value })} />
            </Field>
            <Button type="submit" variant="primary" disabled={busy}>Create ticket</Button>
            <Button onClick={close}>Cancel</Button>
            {error && <p role="alert" className="basis-full text-[13px] text-bad">{error}</p>}
          </FormRow>
        </Modal>
      )}
    </Card>
  );
}
