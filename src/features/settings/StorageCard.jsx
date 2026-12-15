import Card from '../../components/ui/Card.jsx';
import { cn } from '../../lib/cn.js';
import { useData } from '../../state/DataContext.jsx';

// Trình duyệt giới hạn khoảng 5 triệu ký tự (tên khoá + nội dung) cho mỗi trang web
const LIMIT = 5 * 1024 * 1024;
const mb = (n) => `${(n / 1024 / 1024).toFixed(2)} MB`;

const usedSize = () => Object.keys(localStorage).reduce((sum, key) => sum + key.length + (localStorage.getItem(key) || '').length, 0);

export default function StorageCard() {
  useData(); // vẽ lại khi dữ liệu thay đổi / sau khi Sync
  const used = usedSize();
  const percent = Math.min(100, (used / LIMIT) * 100);
  const tone = percent >= 90 ? 'bg-bad' : percent >= 70 ? 'bg-warn' : 'bg-brand';
  return (
    <Card title="Local storage">
      <p className="mb-2 text-sm"><strong className="tabular-nums">{mb(used)}</strong> of 5 MB used ({Math.round(percent)}%)</p>
      <div role="meter" aria-label="Local storage used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)} className="h-2.5 overflow-hidden rounded-full bg-surface-3">
        <div className={cn('h-full rounded-full', tone)} style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-[13px] text-muted">Data saved in this browser on this computer, for all accounts that have signed in here.</p>
    </Card>
  );
}
