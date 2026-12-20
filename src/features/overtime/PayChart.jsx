import { useEffect, useRef } from 'react';
import { cn } from '../../lib/cn.js';
import { fmtDate } from '../../lib/format.js';

/* Tiền overtime của mọi fortnight, cuộn ngang (1 series nên không cần legend). amount null = chưa import.
   Bấm 1 cột để xem kỳ đó. focus = start của fortnight cần cuộn tới. */
export default function PayChart({ bars, selected, focus, onSelect, money }) {
  const box = useRef(null);
  useEffect(() => {
    const el = box.current?.querySelector(`[data-start="${focus}"]`);
    if (el) box.current.scrollLeft = el.offsetLeft - (box.current.clientWidth - el.offsetWidth) / 2;
  }, [focus]);
  const max = Math.max(0, ...bars.map((b) => b.amount || 0));
  return (
    <div ref={box} className="relative mb-4 flex items-end gap-2 overflow-x-auto pb-2" role="group" aria-label="Overtime pay by fortnight">
      {bars.map((b) => {
        const range = `${fmtDate(b.start)} – ${fmtDate(b.end)}`;
        const value = b.amount === null ? 'not imported' : money(b.amount);
        return (
          <button key={b.start} data-start={b.start} type="button" disabled={b.amount === null} onClick={() => onSelect(b.id)}
            aria-pressed={b.id === selected} title={`${range}: ${value}`} className="group/bar flex w-24 shrink-0 flex-col items-center gap-1">
            <span className={cn('text-xs tabular-nums', b.amount === null ? 'text-muted' : 'font-semibold')}>{b.amount === null ? '—' : value}</span>
            <span className="flex h-32 w-full items-end justify-center border-b border-line">
              <span className={cn('w-6 rounded-t', b.id === selected ? 'bg-brand' : 'bg-brand/45 group-hover/bar:bg-brand/70')}
                style={{ height: `${max ? ((b.amount || 0) / max) * 100 : 0}%` }} />
            </span>
            <span className="text-[11px] text-muted">{fmtDate(b.start)}</span>
          </button>
        );
      })}
    </div>
  );
}
