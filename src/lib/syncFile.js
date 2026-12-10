/* Nút Sync: nhớ một file backup trên máy (File System Access API, Chrome / Edge).
   Trình duyệt không cho web đọc đường dẫn tùy ý, nên người dùng chọn file một lần trong Settings;
   sau đó Sync đọc lại đúng file đó (có thể hỏi cấp quyền lại mỗi phiên). */
const DB = 'roster-sync', STORE = 'handles', KEY = 'backup';

export const syncSupported = () => typeof window.showOpenFilePicker === 'function';

const open = () => new Promise((resolve, reject) => {
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => req.result.createObjectStore(STORE);
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
const run = async (mode, fn) => {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
};

export const savedHandle = () => run('readonly', (s) => s.get(KEY));
export const clearHandle = () => run('readwrite', (s) => s.delete(KEY));

// Mở hộp chọn file, bắt đầu ở thư mục Downloads
export async function chooseFile() {
  const [handle] = await window.showOpenFilePicker({
    startIn: 'downloads',
    types: [{ description: 'Roster backup', accept: { 'application/zip': ['.zip'], 'application/json': ['.json'] } }],
  });
  await run('readwrite', (s) => s.put(handle, KEY));
  return handle;
}

// Đọc lại file đã chọn; hỏi quyền nếu cần (phải gọi từ thao tác bấm nút)
export async function readSavedFile() {
  const handle = await savedHandle();
  if (!handle) return null;
  if ((await handle.queryPermission({ mode: 'read' })) !== 'granted' && (await handle.requestPermission({ mode: 'read' })) !== 'granted') {
    throw new Error('Permission to read the sync file was denied.');
  }
  return handle.getFile();
}
