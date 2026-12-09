import { useCan } from '../../auth/SessionContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { REVIEWS, fmtDate, isPending } from '../../lib/format.js';
import { useReview } from './useReview.js';

// Mục duyệt nằm ở trang chi tiết: admin đánh dấu / hoàn tác, người khác chỉ xem. Cả hai xong mới hết pending.
export default function ReviewSection({ employee }) {
  const { approve } = useCan('staff');
  const review = useReview();
  return (
    <Card className="max-w-xl">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2>Approval</h2>
        {isPending(employee) ? <Badge tone="warn">Pending</Badge> : <Badge tone="ok">Approved</Badge>}
      </div>
      <div className="divide-y divide-line">
        {REVIEWS.map(({ id, label }) => {
          const value = employee[id];
          return (
            <div key={id} className="flex items-center gap-3 py-2.5">
              <span className={value ? 'text-ok' : 'text-muted'} aria-hidden="true">{value ? '✓' : '○'}</span>
              <div className="flex-1">
                <div className="font-medium">{label}</div>
                <div className="text-[13px] text-muted">
                  {value ? (typeof value === 'string' ? `Reviewed on ${fmtDate(value)}` : 'Reviewed') : 'Not reviewed yet'}
                </div>
              </div>
              {approve && (value
                ? <Button size="sm" onClick={() => review(employee, id, false)}>Undo</Button>
                : <Button size="sm" variant="success" onClick={() => review(employee, id, true)}>Mark reviewed</Button>)}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
