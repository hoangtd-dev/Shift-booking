import { useState } from 'react';
import Card from '../../components/ui/Card.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import { cn } from '../../lib/cn.js';
import { hoursText } from '../../lib/format.js';
import { HEAVY_HOURS, WEEKLY_LIMIT } from '../../lib/overview.js';

const PERIODS = [['week', 'Week'], ['fortnight', 'Fortnight']];

// Giờ làm của những người nhiều giờ, theo tuần hoặc 2 tuần; vạch đứng là mốc của Warnings (38 giờ/tuần, 76 giờ/2 tuần)
export default function WorkloadBars({ week, fortnight, open }) {
  const [period, setPeriod] = useState('week');
  const double = period === 'fortnight';
  const rows = double ? fortnight : week;
  const factor = double ? 2 : 1;
  const limit = WEEKLY_LIMIT * factor;
  const from = HEAVY_HOURS * factor;
  const span = double ? 'fortnight' : 'week';
  const max = Math.max(limit, ...rows.map((r) => r.hours)) * 1.05;
  return (
    <Card title={`Hours this ${span} (${rows.length})`}>
      <Segmented options={PERIODS} value={period} onChange={setPeriod} />
      <p className="mb-3 text-[13px] text-muted">
        {rows.length} staff with {from} h or more. The line marks {limit} h per {span}.{double && ' Fortnight = the selected week and the next one.'}
      </p>
      {!rows.length ? <p className="text-[13px] text-muted">Nobody has {from} h or more this {span}.</p> : (
        <ul className="flex flex-col gap-1.5">
          {rows.map((r) => (
            <li key={r.employee.userName}>
              <button type="button" onClick={() => open(r.employee)} className="flex w-full items-center gap-3 rounded-lg px-1 py-0.5 text-left hover:bg-surface-2">
                <span className="w-36 shrink-0 truncate font-medium max-[800px]:w-24">{r.employee.userName}</span>
                <span className="relative h-3 flex-1 rounded-full bg-surface-3">
                  <span className={cn('absolute inset-y-0 left-0 rounded-full', r.hours > limit ? 'bg-warn' : 'bg-brand')} style={{ width: `${(r.hours / max) * 100}%` }} />
                  <span className="absolute inset-y-[-3px] w-px bg-ink/40" style={{ left: `${(limit / max) * 100}%` }} />
                </span>
                <span className="w-20 shrink-0 text-right text-[13px] text-muted">{hoursText(r.hours)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
