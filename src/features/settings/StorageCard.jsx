import Card from '../../components/ui/Card.jsx';
import { DATA_LABELS } from '../../lib/archive.js';
import { cn } from '../../lib/cn.js';
import { useData } from '../../state/DataContext.jsx';

// Trình duyệt giới hạn khoảng 5 triệu ký tự (tên khoá + nội dung) cho mỗi trang web
const LIMIT = 5 * 1024 * 1024;
const LABELS = { ...DATA_LABELS, overtime: 'Overtime flags', settings: 'Settings' };
const size = (n) => (n >= 1024 * 1024 / 100 ? `${(n / 1024 / 1024).toFixed(2)} MB` : `${(n / 1024).toFixed(1)} KB`);

// Dung lượng theo loại dữ liệu (khoá "roster:<tài khoản>:<loại>", cộng mọi tài khoản), lớn nhất đứng trước
function usage() {
  const byType = new Map();
  for (const key of Object.keys(localStorage)) {
    const [prefix, , name] = key.split(':');
    const label = (prefix === 'roster' && LABELS[name]) || 'Other';
    byType.set(label, (byType.get(label) || 0) + key.length + (localStorage.getItem(key) || '').length);
  }
  return [...byType].sort((a, b) => b[1] - a[1]);
}

export default function StorageCard() {
  useData(); // vẽ lại khi dữ liệu thay đổi / sau khi Sync
  const rows = usage();
  const used = rows.reduce((sum, [, n]) => sum + n, 0);
  const percent = Math.min(100, (used / LIMIT) * 100);
  const tone = percent >= 90 ? 'bg-bad' : percent >= 70 ? 'bg-warn' : 'bg-brand';
  return (
    <Card title="Local storage">
      <p className="mb-2 text-sm"><strong className="tabular-nums">{size(used)}</strong> of 5 MB used ({Math.round(percent)}%)</p>
      <div role="meter" aria-label="Local storage used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)} className="h-2.5 overflow-hidden rounded-full bg-surface-3">
        <div className={cn('h-full rounded-full', tone)} style={{ width: `${percent}%` }} />
      </div>

      {/* thanh của từng loại tính theo loại lớn nhất, % là phần trong tổng đã dùng */}
      <ul className="mt-4 flex flex-col gap-1.5">
        {rows.map(([label, n]) => (
          <li key={label} className="grid grid-cols-[9rem_1fr_8rem] items-center gap-3 text-[13px]">
            <span>{label}</span>
            <span aria-hidden="true" className="h-1.5 rounded-full bg-surface-3">
              <span className="block h-full rounded-full bg-brand" style={{ width: `${(n / rows[0][1]) * 100}%` }} />
            </span>
            <span className="text-right tabular-nums text-muted">{size(n)} · {Math.round((n / used) * 100)}%</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[13px] text-muted">This browser only, all accounts.</p>
    </Card>
  );
}
