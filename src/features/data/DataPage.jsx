import { useCan } from '../../auth/SessionContext.jsx';
import Button, { buttonClass } from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useLoading } from '../../components/ui/Loading.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { todayDate } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';
import { ADMIN_KEYS, downloadBackup, parseBackup } from '../../state/storage.js';

export default function DataPage() {
  const { data, commit, setLoadErrors } = useData();
  const status = useMessage();
  const { remove } = useCan('data');
  const admin = useCan('dashboard').view;
  // staff không được đụng tới dữ liệu dashboard khi xuất / nhập
  const allowed = (source) => (admin ? source : Object.fromEntries(Object.entries(source).filter(([k]) => !ADMIN_KEYS.includes(k))));
  const loading = useLoading();

  const restore = async (ev) => {
    const input = ev.target;
    const file = input.files[0];
    if (!file) return;
    try {
      const clean = allowed(await loading.run('Loading data…', async () => parseBackup(await file.text())));
      if (!confirm('Current data will be REPLACED with the backup. Continue?')) return;
      if (commit(clean)) {
        status.ok(`Restored ${clean.employees.length} staff, ${clean.shifts.length} shifts, ${clean.holidays.length} leave records, ${clean.documents?.length ?? 0} documents.`);
      } else {
        commit(data); // ghi dở thì trả lại dữ liệu cũ
      }
    } catch (e) {
      status.error('Could not restore: ' + e.message);
    } finally {
      input.value = '';
    }
  };

  const clearAll = () => {
    if (!confirm('Delete all staff, shifts, leave and documents? This cannot be undone.')) return;
    if (!commit({ employees: [], shifts: [], holidays: [], documents: [], teamMembers: [], emailLogs: [] })) return;
    setLoadErrors([]);
    status.ok('All data deleted.');
  };

  return (
    <Card title="Data">
      <p className="mb-3 text-[13px] text-muted">Export a file to move data to another computer. Only files exported by this app can be imported.</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={() => downloadBackup(allowed(data), todayDate())}>Export data</Button>
        <label className={`${buttonClass()} cursor-pointer`}>
          Import from exported file <input type="file" accept=".json" className="sr-only" onChange={restore} />
        </label>
        {remove && <Button variant="danger" onClick={clearAll}>Delete all data</Button>}
      </div>
      <Message message={status.message} />
      {loading.overlay}
    </Card>
  );
}
