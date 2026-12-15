import { isPending, reviewProgress } from '../../lib/format.js';
import { cn } from '../../lib/cn.js';

const TONES = {
  neutral: 'bg-surface-3 text-muted',
  brand: 'bg-brand/15 text-brand-text',
  ok: 'bg-ok/10 text-ok',
  warn: 'bg-warn/10 text-warn',
  bad: 'bg-bad/10 text-bad',
};

export default function Badge({ tone = 'neutral', className, children, ...rest }) {
  return <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold', TONES[tone], className)} {...rest}>{children}</span>;
}

// Đã duyệt thì không hiện gì.
// count: chỉ hiện số mục duyệt còn thiếu (dùng trong bảng cho gọn)
export const PendingBadge = ({ employee, count }) => {
  if (!employee || !isPending(employee)) return null;
  const { done, total } = reviewProgress(employee);
  const label = `${total - done} pending item${total - done === 1 ? '' : 's'}`;
  return count
    ? <Badge tone="warn" className="ml-1 tabular-nums" title={label} aria-label={label}>{total - done}</Badge>
    : <Badge tone="warn" className="ml-1">Pending</Badge>;
};
