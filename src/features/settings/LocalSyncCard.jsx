import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { DATA_LABELS } from '../../lib/archive.js';
import { useData } from '../../state/DataContext.jsx';
import { KEYS, parseBackup } from '../../state/storage.js';

// Đọc dữ liệu bản cũ còn trong localStorage của trình duyệt này; khóa nào hỏng hoặc rỗng thì bỏ qua
function readLocal() {
  const raw = {};
  for (const key of KEYS) {
    try {
      const list = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(list) && list.length) raw[key] = list;
    } catch { /* bỏ qua */ }
  }
  return raw;
}

/* Chỉ superadmin: đẩy dữ liệu đang nằm ở localStorage của trình duyệt lên server (Blob). */
export default function LocalSyncCard() {
  const { commit } = useData();
  const status = useMessage();

  const run = () => {
    try {
      const raw = readLocal();
      if (!Object.keys(raw).length) return status.error('No data found in this browser\'s local storage.');
      const clean = parseBackup(JSON.stringify(raw));
      const parts = Object.keys(clean).map((k) => `${clean[k].length} ${DATA_LABELS[k].toLowerCase()}`).join(', ');
      if (!confirm(`Upload ${parts} from this browser to the server? It REPLACES the same data on the server.`)) return;
      commit(clean);
      status.ok(`Uploading ${parts} to the server.`);
    } catch (e) {
      status.error(e.message);
    }
  };

  return (
    <Card title="Sync local data to server (super admin)">
      <p className="mb-3 text-[13px] text-muted">Uploads the data still stored in this browser (old local storage) to the server. Types that are empty locally are left untouched on the server.</p>
      <Button variant="primary" onClick={run}>Sync to server</Button>
      <Message message={status.message} />
    </Card>
  );
}
