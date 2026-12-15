import { useCallback, useEffect, useState } from 'react';
import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import { isAdminUser, useSession } from '../../auth/SessionContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { DateInput, Field, FormRow, Select } from '../../components/ui/Field.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { api } from '../../lib/api.js';
import { cn } from '../../lib/cn.js';
import { byName } from '../../lib/employees.js';
import { fmtDate, todayDate, updatedWhenOf } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';

const REASONS = {
  'shift-removed': { tone: 'bad', label: 'Shift permanently removed' },
  'shift-added': { tone: 'brand', label: 'New shift added' },
  'shift-updated': { tone: 'warn', label: 'Shift permanently updated' },
};
const empty = () => ({ staff: '', reason: '', effectiveDate: todayDate() });

// Còn bao lâu tới ngày hiệu lực: quá hạn / hôm nay / sắp tới
function due(date) {
  const days = Math.round((Date.parse(date) - Date.parse(todayDate())) / 86400000);
  if (days < 0) return { tone: 'bad', text: `${-days} day${days === -1 ? '' : 's'} overdue` };
  if (days === 0) return { tone: 'warn', text: 'Today' };
  return { tone: days <= 7 ? 'warn' : 'neutral', text: `In ${days} day${days === 1 ? '' : 's'}` };
}


/* Ticket cần xử lý. Luôn đọc / ghi thẳng server (không qua bản cache) để mọi người thấy ngay ticket của nhau.
   Ai cũng thêm được, không sửa. Xoá: người tạo hoặc superadmin. Mark done: admin / superadmin. Cả hai đều xoá hẳn. */
export default function Tickets({ active, open }) {
  const { data } = useData();
  const { username, role } = useSession();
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
  const remove = async (t, done) => {
    if (await confirmDialog({ title: done ? 'Mark ticket done?' : 'Delete ticket?', message: `${done ? 'Mark done' : 'Delete'} the ticket for ${t.staff}? It is removed permanently.`, confirmLabel: done ? 'Mark done' : 'Delete', variant: done ? 'primary' : 'danger' })) call({ method: 'DELETE', body: { id: t.id, done } });
  };

  const list = (tickets || []).slice().sort((a, b) => (a.effectiveDate || '').localeCompare(b.effectiveDate || '')); // hiệu lực sớm đứng trước

  return (
    <section className="mb-4 rounded-2xl border border-line bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-2.5">
        <div className="flex items-center gap-2.5">
          <h2>Tickets to solve</h2>
          {tickets && <span className={cn('rounded-full px-2 text-xs font-bold leading-5', list.length ? 'bg-bad text-white' : 'bg-surface-3 text-muted')}>{list.length}</span>}
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" disabled={busy} onClick={() => call()}>{busy ? 'Loading…' : 'Refresh'}</Button>
          <Button variant="primary" onClick={() => setAdding(true)}>+ New ticket</Button>
        </div>
      </header>

      <div className="px-3 py-1.5">
        {error && !adding && <p role="alert" className="mb-3 rounded-lg bg-bad/10 px-3 py-2 text-[13px] text-bad">{error}</p>}
        {!list.length ? (
          <p className="py-4 text-center text-[13px] text-muted">{tickets ? '✓ All clear, no open tickets.' : busy ? 'Loading tickets…' : ''}</p>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((t) => {
              const reason = REASONS[t.reason] || { tone: 'neutral', label: t.reason };
              const employee = data.employees.find((e) => e.userName === t.staff);
              const when = t.effectiveDate && due(t.effectiveDate);
              const canDelete = role === 'superadmin' || t.createdByUser === username;
              return (
                // một dòng: tên · lý do · ngày hiệu lực · người tạo · nút (màn hình hẹp thì tự xuống dòng)
                <li key={t.id} className="flex items-center gap-3 px-2 py-1.5 hover:bg-surface-2 max-[800px]:flex-wrap">
                  {employee
                    ? <button type="button" title="Open schedule" onClick={() => open(employee)} className="w-48 shrink-0 truncate text-left font-semibold hover:text-brand-text hover:underline">{t.staff}</button>
                    : <strong className="w-48 shrink-0 truncate">{t.staff}</strong>}
                  <Badge tone={reason.tone} className="shrink-0 whitespace-nowrap">{reason.label}</Badge>
                  {when && (
                    <span className="flex shrink-0 items-center gap-2 text-[13px] whitespace-nowrap tabular-nums">
                      {fmtDate(t.effectiveDate)}<Badge tone={when.tone}>{when.text}</Badge>
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate text-right text-xs text-muted" title={updatedWhenOf({ updatedAt: t.createdAt })}>by {t.createdBy}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    {isAdminUser(role) && <IconButton icon="save" label={`Mark done: ${t.staff}`} variant="success" disabled={busy} onClick={() => remove(t, true)} />}
                    {canDelete && <IconButton icon="delete" label={`Delete ticket for ${t.staff}`} variant="ghost" className="hover:text-bad!" disabled={busy} onClick={() => remove(t, false)} />}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {adding && (
        <Modal title="New ticket" onClose={close}>
          <FormRow onSubmit={submit}>
            <Field label="Staff member" className="basis-full">
              <Select searchable required placeholder="Select staff…" value={form.staff} onChange={(e) => setForm({ ...form, staff: e.target.value })}
                options={data.employees.slice().sort(byName).map((e) => [e.userName, e.userName])} />
            </Field>
            <Field label="Reason" className="basis-full">
              <Select required placeholder="Select a reason…" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}
                options={Object.entries(REASONS).map(([id, r]) => [id, r.label])} />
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
    </section>
  );
}
