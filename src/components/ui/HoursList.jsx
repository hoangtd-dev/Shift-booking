import { cn } from '../../lib/cn.js';
import { hoursText } from '../../lib/format.js';

/* Thanh giờ làm từng người (dùng ở Overview và Overtime). rows [{ employee, hours, mark?, note?, leave? }]; vạch đứng là mốc `limit`. */
export default function HoursList({ rows, limit, open, empty }) {
  if (!rows.length) return <p className="text-[13px] text-muted">{empty}</p>;
  const max = Math.max(limit, ...rows.map((r) => r.hours)) * 1.05;
  return (
    <ul className="flex flex-col gap-1.5">
      {rows.map((r) => (
        <li key={r.employee.userName}>
          <button type="button" onClick={() => open(r.employee)} className="flex w-full items-center gap-3 rounded-lg px-1 py-0.5 text-left hover:bg-surface-2">
            <span className="w-36 shrink-0 truncate font-medium max-[800px]:w-24">{r.mark && <span className="mr-1 text-warn">{r.mark}</span>}{r.employee.userName}
              {r.leave && <span className="block w-fit rounded bg-warn/15 px-1 text-[11px] font-semibold text-warn">on leave</span>}
            </span>
            <span className="relative h-3 flex-1 rounded-full bg-surface-3">
              <span className={cn('absolute inset-y-0 left-0 rounded-full', r.hours > limit ? 'bg-warn' : 'bg-brand')} style={{ width: `${(r.hours / max) * 100}%` }} />
              <span className="absolute inset-y-[-3px] w-px bg-ink/40" style={{ left: `${(limit / max) * 100}%` }} />
            </span>
            <span className="w-20 shrink-0 text-right text-[13px] text-muted">{hoursText(r.hours)}</span>
            {r.note && <span className="w-16 shrink-0 text-right text-[11px] text-muted max-[800px]:hidden">{r.note}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
