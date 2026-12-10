import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Button from '../components/ui/Button.jsx';
import { api } from '../lib/api.js';
import { normalise } from './storage.js';

const DataContext = createContext(null);
export const useData = () => useContext(DataContext);

async function fetchAll() {
  const [raw, settings] = await Promise.all([api('/api/data'), api('/api/settings')]);
  const data = normalise(raw);
  return { data, shiftsFiltered: data.shifts.length !== (raw.shifts || []).length, settings };
}

export function DataProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', error: '' });
  const [data, setData] = useState(null);
  const [settings, setSettings] = useState({ shared: {}, prefs: {} });
  const [loadErrors, setLoadErrors] = useState([]);
  const queue = useRef(Promise.resolve()); // ghi lần lượt, đúng thứ tự thao tác

  const reload = useCallback(async () => {
    setState({ status: 'loading', error: '' });
    try {
      const loaded = await fetchAll();
      setData(loaded.data);
      setSettings(loaded.settings);
      document.documentElement.dataset.theme = loaded.settings.prefs.theme === 'dark' ? 'dark' : 'light';
      if (loaded.shiftsFiltered) queue.current = queue.current.then(() => api('/api/data', { method: 'PUT', body: { shifts: loaded.data.shifts } })).catch(() => {});
      setState({ status: 'ready', error: '' });
    } catch (e) {
      setState({ status: 'error', error: e.message });
    }
  }, []);
  useEffect(() => { reload(); }, [reload]);

  // Cập nhật giao diện ngay, lưu lên server ở nền; lưu lỗi thì báo và tải lại dữ liệu thật từ server
  const commit = useCallback((changes) => {
    setData((old) => ({ ...old, ...changes }));
    queue.current = queue.current
      .then(() => api('/api/data', { method: 'PUT', body: changes }))
      .catch(async (e) => {
        alert(`Could not save: ${e.message}`);
        try {
          const loaded = await fetchAll();
          setData(loaded.data);
        } catch { /* giữ nguyên */ }
      });
    return true;
  }, []);

  const saveSettings = useCallback((part, changes) => {
    setSettings((old) => ({ ...old, [part]: { ...old[part], ...changes } }));
    api('/api/settings', { method: 'PUT', body: { [part]: changes } }).catch((e) => alert(`Could not save settings: ${e.message}`));
  }, []);

  const value = useMemo(
    () => ({ data, commit, loadErrors, setLoadErrors, settings, saveShared: (c) => saveSettings('shared', c), savePrefs: (c) => saveSettings('prefs', c) }),
    [data, commit, loadErrors, settings, saveSettings],
  );

  if (state.status !== 'ready') {
    return (
      <div className="grid min-h-screen place-items-center p-4 text-center">
        {state.status === 'loading'
          ? <p className="text-muted">Loading…</p>
          : <div className="flex flex-col items-center gap-3"><p className="text-bad" role="alert">{state.error}</p><Button onClick={reload}>Try again</Button></div>}
      </div>
    );
  }
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
