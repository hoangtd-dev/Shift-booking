import { isPending } from '../../lib/format.js';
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
export const PendingBadge = ({ employee }) => (employee && isPending(employee) ? <Badge tone="warn" className="ml-1">Pending</Badge> : null);
