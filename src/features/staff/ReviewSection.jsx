import { useCan } from '../../auth/SessionContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Select } from '../../components/ui/Field.jsx';
import { useData } from '../../state/DataContext.jsx';
import { PERFORMANCE_OPTIONS, REVIEWS, fmtDate, isAuto, isPending, reviewProgress, reviewValue, withPerformance } from '../../lib/format.js';
import { useReview } from './useReview.js';

// Mục duyệt nằm ở trang chi tiết: mọi role đánh dấu / hoàn tác. Đủ tất cả mục mới hết pending.
export default function ReviewSection({ employee }) {
  const { approve } = useCan('staff');
  const review = useReview();
  const { data, commit } = useData();
  const setPerformance = (value) => commit({ employees: data.employees.map((x) => (x === employee ? withPerformance(x, value) : x)) });
  const { done, total, percent } = reviewProgress(employee);
  return (
    <Card className="max-w-xl">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2>Approval</h2>
        {isPending(employee) ? <Badge tone="warn">Pending</Badge> : <Badge tone="ok">Approved</Badge>}
      </div>
      <div className="mb-3">
        <div className="mb-1 flex items-baseline justify-between text-[13px]">
          <span className="text-muted">{done} of {total} done</span>
          <strong className="text-base">{percent}%</strong>
        </div>
        <div role="progressbar" aria-label="Approval progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
          className="h-2 overflow-hidden rounded-full bg-surface-3">
          <div className={percent === 100 ? 'h-full bg-ok transition-all' : 'h-full bg-brand transition-all'} style={{ width: `${percent}%` }} />
        </div>
      </div>
      <div className="mb-3 flex items-center gap-3">
        <span className="font-medium">Performance</span>
        <Select aria-label="Performance" options={[['', 'Not rated'], ...PERFORMANCE_OPTIONS]} value={employee.performance || ''} onChange={(ev) => setPerformance(ev.target.value)} />
        <span className="text-[13px] text-muted">Changing it needs a new confirmation.</span>
      </div>
      <div className="divide-y divide-line">
        {REVIEWS.map((item) => {
          const { id, label } = item;
          const value = reviewValue(employee, item);
          const auto = isAuto(employee, item);
          return (
            <div key={id} className="flex items-center gap-3 py-2.5">
              <span className={value ? 'text-ok' : 'text-muted'} aria-hidden="true">{value ? '✓' : '○'}</span>
              <div className="flex-1">
                <div className="font-medium">{label}</div>
                <div className="text-[13px] text-muted">
                  {!value && item.needs && !item.needs(employee) ? item.needsNote : auto ? `Done automatically: ${item.autoNote.toLowerCase()}` : value ? (typeof value === 'string' ? `Done on ${fmtDate(value)}` : 'Done') : 'Not done yet'}
                </div>
              </div>
              {approve && !auto && (value
                ? <Button size="sm" onClick={() => review(employee, id, false)}>Undo</Button>
                : <Button size="sm" variant="success" disabled={item.needs && !item.needs(employee)} onClick={() => review(employee, id, true)}>Mark done</Button>)}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
