import Card from '../../components/ui/Card.jsx';
import { cn } from '../../lib/cn.js';
import { hoursText } from '../../lib/format.js';
import { HEAVY_HOURS, WEEKLY_LIMIT } from '../../lib/overview.js';

// Giờ làm trong tuần của những người nhiều giờ nhất; vạch đứng là mốc 38 giờ/tuần (76 giờ / 2 tuần) của Warnings
export default function WorkloadBars({ rows, open }) {
  const max = Math.max(WEEKLY_LIMIT, ...rows.map((r) => r.total)) * 1.05;
  return (
    <Card title={`Hours this week (${rows.length})`}>
      <p className="mb-3 text-[13px] text-muted">{rows.length} staff with {HEAVY_HOURS} h or more. The line marks {WEEKLY_LIMIT} h/week (76 h per fortnight).</p>
      {!rows.length ? <p className="text-[13px] text-muted">Nobody has {HEAVY_HOURS} h or more this week.</p> : (
        <ul className="flex flex-col gap-1.5">
          {rows.map((r) => (
            <li key={r.employee.userName}>
              <button type="button" onClick={() => open(r.employee)} className="flex w-full items-center gap-3 rounded-lg px-1 py-0.5 text-left hover:bg-surface-2">
                <span className="w-36 shrink-0 truncate font-medium max-[800px]:w-24">{r.employee.userName}</span>
                <span className="relative h-3 flex-1 rounded-full bg-surface-3">
                  <span className={cn('absolute inset-y-0 left-0 rounded-full', r.total > WEEKLY_LIMIT ? 'bg-warn' : 'bg-brand')} style={{ width: `${(r.total / max) * 100}%` }} />
                  <span className="absolute inset-y-[-3px] w-px bg-ink/40" style={{ left: `${(WEEKLY_LIMIT / max) * 100}%` }} />
                </span>
                <span className="w-20 shrink-0 text-right text-[13px] text-muted">{hoursText(r.total)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
