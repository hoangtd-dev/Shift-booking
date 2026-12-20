import { cn } from '../../lib/cn.js';
import { fmtDate } from '../../lib/format.js';

// Tiền overtime của từng fortnight đã import (1 series nên không cần legend). Bấm 1 cột để xem kỳ đó.
export default function PayChart({ bars, selected, onSelect, money }) {
  const max = Math.max(...bars.map((b) => b.amount));
  return (
    <div className="mb-4 flex items-end gap-2 overflow-x-auto" role="group" aria-label="Overtime pay by fortnight">
      {bars.map((b) => {
        const range = `${fmtDate(b.start)} – ${fmtDate(b.end)}`;
        return (
          <button key={b.id} type="button" onClick={() => onSelect(b.id)} aria-pressed={b.id === selected} title={`${range}: ${money(b.amount)}`}
            className="group/bar flex min-w-20 max-w-32 flex-1 flex-col items-center gap-1">
            <span className="text-xs font-semibold tabular-nums">{money(b.amount)}</span>
            <span className="flex h-32 w-full items-end justify-center border-b border-line">
              <span className={cn('w-6 rounded-t', b.id === selected ? 'bg-brand' : 'bg-brand/45 group-hover/bar:bg-brand/70')}
                style={{ height: `${max ? (b.amount / max) * 100 : 0}%` }} />
            </span>
            <span className="text-[11px] text-muted">{fmtDate(b.start)}</span>
          </button>
        );
      })}
    </div>
  );
}
