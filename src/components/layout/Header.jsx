import { useMemo, useState } from 'react';
import { useImport } from '../../features/settings/useImport.js';
import { readSavedFile, syncSupported } from '../../lib/syncFile.js';
import { awardReport } from '../../lib/award.js';
import { cn } from '../../lib/cn.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import Button from '../ui/Button.jsx';

// Trình duyệt không nhớ được file: mở hộp chọn file thường
const pickFallback = () => new Promise((resolve, reject) => {
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.zip,.json' });
  input.onchange = () => (input.files[0] ? resolve(input.files[0]) : reject(new DOMException('cancel', 'AbortError')));
  input.click();
});

export default function Header({ tabs }) {
  const { data } = useData();
  const { tab, setTab, week, setNeedSync } = useUi();
  const importFile = useImport();
  const [syncing, setSyncing] = useState(false);
  const [note, setNote] = useState('');
  const warnings = useMemo(() => awardReport(data, week).filter((r) => r.issues.length).length, [data, week]);
  // Sync: đọc file đã chọn trong Settings (chưa chọn thì mở hộp chọn file) rồi nhập
  const sync = async () => {
    setSyncing(true);
    setNote('');
    try {
      let file = syncSupported() ? await readSavedFile() : null;
      if (!file && syncSupported()) { // chưa setup: sang Settings chọn file một lần
        setNeedSync(true);
        setTab('settings');
        setSyncing(false);
        return;
      }
      file ||= await pickFallback();
      const result = await importFile(file, 'Current data');
      if (result) setNote(`Synced ${file.name} at ${new Date().toLocaleTimeString()}`);
    } catch (e) {
      if (e.name !== 'AbortError') setNote(`Sync failed: ${e.message}`);
    }
    setSyncing(false);
  };
  const current = tab === 'detail' ? 'staff' : tab;

  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-bg px-6 py-3 max-[800px]:static max-[800px]:px-3">
      <h1 className="text-base font-bold">
        Roster management
      </h1>
      <nav className="flex gap-0.5 rounded-xl border border-line bg-surface p-1 max-[800px]:w-full max-[800px]:overflow-x-auto">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} aria-current={current === id ? 'page' : undefined}
            className={cn('min-h-8.5 flex-[1_0_auto] rounded-lg px-2.5 font-medium',
              current === id ? 'bg-surface-3 ring-1 ring-line-strong' : 'text-muted hover:bg-surface-2 hover:text-ink')}>
            {label}
            {id === 'award' && warnings > 0 && <span className="ml-1.5 inline-block min-w-4.5 rounded-full bg-bad px-1 text-[11px] font-bold text-bg">{warnings}</span>}
          </button>
        ))}
      </nav>
      <div className="flex items-center gap-2">
        {note && <span className="max-w-64 truncate text-xs text-muted" title={note} role="status">{note}</span>}
        <Button size="sm" onClick={sync} disabled={syncing} title="Import the file chosen in Settings">{syncing ? 'Syncing…' : 'Sync'}</Button>
        <Button size="sm" variant={current === 'settings' ? 'default' : 'ghost'} onClick={() => setTab('settings')}>Settings</Button>
      </div>
    </header>
  );
}
