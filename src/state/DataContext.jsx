import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from '../auth/SessionContext.jsx';
import Button from '../components/ui/Button.jsx';
import { api } from '../lib/api.js';
import { cleanShifts } from '../lib/address.js';
import { KEYS, normalise } from './storage.js';

const DataContext = createContext(null);
export const useData = () => useContext(DataContext);

/* Giao diện luôn đọc từ localStorage (bản sao theo từng tài khoản). Chỉ khi bấm Sync (hoặc lần đầu chưa có gì)
   mới tải dữ liệu mới nhất từ server về. Mọi thay đổi vẫn được lưu lên server ở nền.
   Overtime flags cũng vậy (lưu riêng, không nằm trong /api/data). Chỉ Tickets là luôn đọc thẳng server. */
const cacheKey = (username, name) => `roster:${username}:${name}`;
const EMPTY_SETTINGS = { shared: {}, prefs: {} };

function readCache(username) {
  const read = (name) => {
    try { return JSON.parse(localStorage.getItem(cacheKey(username, name))); } catch { return null; }
  };
  const raw = {};
  for (const key of KEYS) raw[key] = read(key);
  // bản lưu cũ trên máy còn số nhà: làm sạch luôn, không đợi Sync
  if (Array.isArray(raw.shifts)) {
    raw.shifts = cleanShifts(raw.shifts);
    try { localStorage.setItem(cacheKey(username, 'shifts'), JSON.stringify(raw.shifts)); } catch { /* đầy bộ nhớ: lần Sync sau sẽ ghi đè */ }
  }
  return { synced: Boolean(read('lastSync')), raw, settings: read('settings') || EMPTY_SETTINGS, overtime: read('overtime'), lastSync: read('lastSync') || '' };
}

async function fetchAll() {
  const [raw, settings, overtime] = await Promise.all([api('/api/data'), api('/api/settings'), api('/api/overtime')]);
  return { data: normalise(raw), settings, overtime };
}

export function DataProvider({ children }) {
  const { username } = useSession();
  const [cache] = useState(() => readCache(username));
  const [state, setState] = useState({ status: cache.synced ? 'ready' : 'loading', error: '' });
  const [data, setData] = useState(() => normalise(cache.raw));
  const [settings, setSettings] = useState(cache.settings);
  const [lastSync, setLastSync] = useState(cache.lastSync);
  const [overtime, setOvertime] = useState(cache.overtime); // { flags, periods }; null = chưa tải được
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [loadErrors, setLoadErrors] = useState([]);
  const queue = useRef(Promise.resolve()); // ghi lên server lần lượt, đúng thứ tự thao tác
  const pending = useRef(0); // số lần lưu đang chờ; chỉ nhận dữ liệu server trả về khi đã hết chờ

  const store = useCallback((name, value) => {
    try {
      localStorage.setItem(cacheKey(username, name), JSON.stringify(value));
    } catch {
      alert('Browser storage is full or blocked. Use Sync after deleting old data.');
    }
  }, [username]);

  const saveOvertime = useCallback((next) => { store('overtime', next); setOvertime(next); }, [store]);
  // Đánh dấu / nhập / xoá: ghi thẳng server, bản local lấy theo kết quả server trả về; lỗi thì ném ra
  const updateOvertime = useCallback(async (options) => {
    const next = await api('/api/overtime', options);
    saveOvertime(next);
    return next;
  }, [saveOvertime]);

  // Tải từ server về, thay bản local; trả về true nếu thành công
  const sync = useCallback(async () => {
    setSyncing(true);
    setSyncError('');
    try {
      const loaded = await fetchAll();
      for (const key of KEYS) store(key, loaded.data[key]);
      store('settings', loaded.settings);
      saveOvertime(loaded.overtime);
      const now = new Date().toISOString();
      store('lastSync', now);
      setData(loaded.data);
      setSettings(loaded.settings);
      setLastSync(now);
      document.documentElement.dataset.theme = loaded.settings.prefs.theme === 'dark' ? 'dark' : 'light';
      setState({ status: 'ready', error: '' });
      return true;
    } catch (e) {
      setSyncError(`Sync failed: ${e.message}`);
      setState((old) => (old.status === 'loading' ? { status: 'error', error: e.message } : old));
      return false;
    } finally {
      setSyncing(false);
    }
  }, [store, saveOvertime]);

  useEffect(() => {
    document.documentElement.dataset.theme = cache.settings.prefs.theme === 'dark' ? 'dark' : 'light';
    if (!cache.synced) sync(); // lần đầu trên trình duyệt này
    else if (!cache.overtime) updateOvertime().catch(() => {}); // bản local cũ chưa có overtime
  }, [cache, sync, updateOvertime]);

  // Cập nhật giao diện và local ngay, lưu lên server ở nền. Lưu server lỗi thì báo để người dùng Sync lại
  const commit = useCallback((input) => {
    // mọi đường ghi (thêm tay, nhập, khôi phục) đều không lưu số nhà
    const changes = input.shifts ? { ...input, shifts: cleanShifts(input.shifts) } : input;
    for (const [key, list] of Object.entries(changes)) store(key, list);
    setData((old) => ({ ...old, ...changes }));
    pending.current += 1;
    queue.current = queue.current
      .then(() => api('/api/data', { method: 'PUT', body: changes }))
      .then(({ data: saved }) => {
        // server gắn "ai sửa / lúc nào" vào từng bản ghi: cập nhật bản local theo đó
        if (pending.current !== 1 || !saved) return;
        const fresh = normalise({ ...Object.fromEntries(KEYS.map((k) => [k, null])), ...saved });
        const next = Object.fromEntries(Object.keys(saved).map((k) => [k, fresh[k]]));
        for (const [key, list] of Object.entries(next)) store(key, list);
        setData((old) => ({ ...old, ...next }));
      })
      .catch((e) => alert(`Saved on this device only, the server rejected it: ${e.message}\nPress Sync to get the server's data back.`))
      .finally(() => { pending.current -= 1; });
    return true;
  }, [store]);

  const saveSettings = useCallback((part, changes) => {
    setSettings((old) => {
      const next = { ...old, [part]: { ...old[part], ...changes } };
      store('settings', next);
      return next;
    });
    api('/api/settings', { method: 'PUT', body: { [part]: changes } }).catch((e) => alert(`Could not save settings on the server: ${e.message}`));
  }, [store]);

  const value = useMemo(() => ({
    data, commit, loadErrors, setLoadErrors, settings, sync, syncing, syncError, lastSync, overtime, updateOvertime,
    saveShared: (c) => saveSettings('shared', c), savePrefs: (c) => saveSettings('prefs', c),
  }), [data, commit, loadErrors, settings, sync, syncing, syncError, lastSync, overtime, updateOvertime, saveSettings]);

  if (state.status !== 'ready') {
    return (
      <div className="grid min-h-screen place-items-center p-4 text-center">
        {state.status === 'loading'
          ? <p className="text-muted">Loading…</p>
          : <div className="flex flex-col items-center gap-3"><p className="text-bad" role="alert">{state.error}</p><Button onClick={sync}>Try again</Button></div>}
      </div>
    );
  }
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
