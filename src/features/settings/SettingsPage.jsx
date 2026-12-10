import { useState } from 'react';
import { useCan, useSession } from '../../auth/SessionContext.jsx';
import Button, { buttonClass } from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Checkbox, Select } from '../../components/ui/Field.jsx';
import { useLoading } from '../../components/ui/Loading.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { DATA_LABELS, ROLE_KEYS, ROLE_LABELS, buildZip, roleOf } from '../../lib/archive.js';
import { yearSlice, yearsIn } from '../../lib/backup.js';
import { todayDate } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';
import { downloadZip } from '../../state/storage.js';
import PasteImport from './PasteImport.jsx';
import SyncCard from './SyncCard.jsx';
import { useImport } from './useImport.js';

export default function SettingsPage({ onLogout }) {
  const { data, commit, setLoadErrors } = useData();
  const { username } = useSession();
  const status = useMessage();
  const { remove, exportData, pasteImport } = useCan('data');
  const importFile = useImport();
  const loading = useLoading();
  const currentYear = Number(todayDate().slice(0, 4));
  const [year, setYear] = useState(currentYear);
  const [role, setRole] = useState('admin'); // gói dữ liệu cho vai trò nào
  const [picked, setPicked] = useState(() => new Set(Object.keys(DATA_LABELS))); // loại dữ liệu được tích
  const keys = ROLE_KEYS[role].filter((k) => picked.has(k));
  const pick = (key, on) => setPicked((old) => { const next = new Set(old); if (on) next.add(key); else next.delete(key); return next; });

  const restore = async (ev) => {
    const input = ev.target;
    const file = input.files[0];
    if (!file) return;
    try {
      const result = await loading.run('Loading data…', () => importFile(file));
      if (result) status.ok(result);
    } catch (e) {
      status.error('Could not restore: ' + e.message);
    } finally {
      input.value = '';
    }
  };
  const exportZip = (source, name, meta) => downloadZip(buildZip(source, role, meta, keys), `${role}-${name}`);

  const clearAll = () => {
    if (!confirm('Delete all staff, shifts, leave and documents? This cannot be undone.')) return;
    if (!commit({ employees: [], shifts: [], holidays: [], documents: [], teamMembers: [], emailLogs: [] })) return;
    setLoadErrors([]);
    status.ok('All data deleted.');
  };

  return (
    <>
      <SyncCard />
      <Card title="Data">
        <p className="mb-3 text-[13px] text-muted">
          {exportData ? 'Export is a .zip with one file per feature (staff.json, schedule.json, leave.json, documents.json, team.json, emails.json). ' : ''}
          Import accepts the .zip exported by this app{' '}(a role only receives the data it may see).
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {exportData && (
            <div className="basis-full rounded-xl border border-line p-3.5">
              <div className="mb-2.5 flex flex-wrap items-center gap-3">
                <Select aria-label="Export for role" value={role} onChange={(e) => setRole(e.target.value)}
                  options={Object.keys(ROLE_KEYS).map((r) => [r, ROLE_LABELS[r]])} />
                <span className="text-[13px] text-muted">Choose what to include:</span>
              </div>
              <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1">
                {Object.entries(DATA_LABELS).map(([key, label]) => {
                  const allowed = ROLE_KEYS[role].includes(key);
                  return <Checkbox key={key} label={label} checked={allowed && picked.has(key)} disabled={!allowed} onChange={(on) => pick(key, on)} />;
                })}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" disabled={!keys.length} onClick={() => exportZip(data, todayDate(), {})}>Export data</Button>
                <div className="flex items-center gap-2">
                  <Select aria-label="Backup year" value={year} onChange={(e) => setYear(Number(e.target.value))}
                    options={yearsIn(data, currentYear).map((y) => [y, y])} />
                  <Button disabled={!keys.length} onClick={() => { const slice = yearSlice(data, year); exportZip(slice, year, { year: slice.year }); }}>Export year</Button>
                </div>
              </div>
            </div>
          )}
          <label className={`${buttonClass()} cursor-pointer`}>
            Import from file <input type="file" accept=".zip,.json" className="sr-only" onChange={restore} />
          </label>
          {remove && <Button variant="danger" onClick={clearAll}>Delete all data</Button>}
        </div>
        <Message message={status.message} />
        {loading.overlay}
      </Card>
      {pasteImport && <PasteImport />}
      <Card title="Account">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[13px] text-muted">Signed in as <strong className="text-ink">{username}</strong> ({roleOf(username)} data)</span>
          <Button onClick={onLogout}>Sign out</Button>
        </div>
      </Card>
    </>
  );
}
