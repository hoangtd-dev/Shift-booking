import { useCan } from '../../auth/SessionContext.jsx';
import { Checkbox } from '../../components/ui/Field.jsx';
import { REVIEWS, fmtDate } from '../../lib/format.js';
import { useReview } from './useReview.js';

// Hai mục duyệt: admin tích được, người khác chỉ xem. Cả hai xong mới hết pending.
export default function ReviewChecklist({ employee }) {
  const { approve } = useCan('staff');
  const review = useReview();
  return (
    <div className="flex flex-col gap-0.5">
      {REVIEWS.map(({ id, label }) => {
        const value = employee[id];
        const date = typeof value === 'string' ? ` · ${fmtDate(value)}` : '';
        return approve
          ? <div key={id} className="flex items-center gap-1.5"><Checkbox label={`${label}${date}`} checked={!!value} onChange={(on) => review(employee, id, on)} /></div>
          : <span key={id} className="text-[13px]">{value ? '✓' : '○'} {label}{date}</span>;
      })}
    </div>
  );
}
