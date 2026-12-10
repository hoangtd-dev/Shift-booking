import { useState } from 'react';
import { readSavedFile, syncSupported } from '../../lib/syncFile.js';
import { useUi } from '../../state/UiContext.jsx';
import { useImport } from './useImport.js';

// Trình duyệt không nhớ được file: mở hộp chọn file thường
const pickFallback = () => new Promise((resolve, reject) => {
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.zip,.json' });
  input.onchange = () => (input.files[0] ? resolve(input.files[0]) : reject(new DOMException('cancel', 'AbortError')));
  input.click();
});

/* Nút Sync: đọc file đã chọn trong Settings rồi nhập. Chưa setup thì chuyển sang Settings.
   Thành công thì ghi lại thời điểm sync gần nhất. */
export function useSync() {
  const importFile = useImport();
  const { setTab, setNeedSync, setLastSync } = useUi();
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  const sync = async () => {
    setSyncing(true);
    setError('');
    try {
      let file = syncSupported() ? await readSavedFile() : null;
      if (!file && syncSupported()) {
        setNeedSync(true);
        setTab('settings');
        return;
      }
      file ||= await pickFallback();
      if (await importFile(file, 'Current data')) setLastSync(new Date().toISOString());
    } catch (e) {
      if (e.name !== 'AbortError') setError(`Sync failed: ${e.message}`);
    } finally {
      setSyncing(false);
    }
  };
  return { sync, syncing, error };
}

export const formatSync = (iso) => (iso ? new Date(iso).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' }) : 'Never');
