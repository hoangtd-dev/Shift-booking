import Avatar from '../../components/ui/Avatar.jsx';
import { PendingBadge } from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { cn } from '../../lib/cn.js';
import { DAYS, distanceText, suburb, timeRange } from '../../lib/format.js';

export default function PersonCard({ result: { employee, free, distance }, days, showDistance }) {
  return (
    <Card>
      <div className="mb-2.5 flex items-center gap-3">
        <Avatar name={employee.userName} />
        <div>
          <strong className="text-[15px]">{employee.userName}</strong><PendingBadge employee={employee} />
          {showDistance && <div className="text-[12.5px] font-medium text-brand-text">{distance ? distanceText(distance) : 'Area unknown'}</div>}
        </div>
      </div>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {days.map((d) => (
          <span key={d} title={free.has(d) ? 'Free' : 'Not free'}
            className={cn('rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold',
              free.has(d) ? 'border-transparent bg-ok/10 text-ok' : 'border-dashed border-line-strong text-muted/70 line-through')}>
            {DAYS[d]}
          </span>
        ))}
      </div>
      {days.filter((d) => free.get(d)?.nearest).map((d) => {
        const s = free.get(d).nearest;
        return <div key={d} className="text-[13px] text-muted">{DAYS[d]} has a shift {timeRange(s)} · {suburb(s.eventScheduleAddress)}</div>;
      })}
    </Card>
  );
}
