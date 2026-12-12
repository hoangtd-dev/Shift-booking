import { useCallback, useRef, useState } from 'react';
import { cn } from '../../lib/cn.js';
import { addDays, mondayOf, pad } from '../../lib/dates.js';
import { fmtDate, todayDate } from '../../lib/format.js';
import Popup, { RequiredProbe, TRIGGER } from './Popup.jsx';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const iso = (y, m, d) => `${String(y).padStart(4, '0')}-${pad(m + 1)}-${pad(d)}`;

/* Chọn ngày bằng lịch (thay input type="date"). value "YYYY-MM-DD", onChange(ev) với ev.target.value.
   min: không cho chọn ngày trước đó. weekRow: tô cả tuần (thứ 2 - chủ nhật) của ngày đang chọn. Không required thì có nút Clear. */
export default function DateInput({ value = '', onChange, min, required, disabled, weekRow, className, ...props }) {
  const anchor = useRef(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ y: 0, m: 0 }); // tháng đang xem
  const close = useCallback(() => setOpen(false), []);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const today = todayDate();

  const show = () => {
    const base = valid ? value : today;
    setView({ y: Number(base.slice(0, 4)), m: Number(base.slice(5, 7)) - 1 });
    setOpen(true);
  };
  const shift = (n) => setView(({ y, m }) => { const t = m + n; return { y: y + Math.floor(t / 12), m: ((t % 12) + 12) % 12 }; });
  const pick = (date) => { onChange?.({ target: { value: date } }); close(); anchor.current?.focus(); };

  // lưới 6 tuần bắt đầu từ thứ 2 của tuần chứa ngày 1
  const start = open ? mondayOf(iso(view.y, view.m, 1)) : '';
  const days = open ? Array.from({ length: 42 }, (_, i) => addDays(start, i)) : [];
  const sameWeek = (d) => weekRow && valid && mondayOf(d) === mondayOf(value);

  return (
    <div className="relative max-w-full">
      <button ref={anchor} type="button" disabled={disabled} aria-haspopup="dialog" aria-expanded={open} onClick={() => (open ? close() : show())}
        className={cn(TRIGGER, 'tabular-nums', className)} {...props}>
        <span className={cn(!valid && 'text-muted')}>{valid ? fmtDate(value) : 'dd/mm/yyyy'}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current stroke-2 text-muted [stroke-linecap:round] [stroke-linejoin:round]"><path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" /></svg>
      </button>
      <RequiredProbe required={required} value={valid ? value : ''} />
      {open && (
        <Popup anchor={anchor} onClose={close} role="dialog" aria-label="Choose date" className="w-72 p-3">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Previous month" onClick={() => shift(-1)} className="grid size-8 place-items-center rounded-lg hover:bg-surface-3">‹</button>
            <strong>{MONTHS[view.m]} {view.y}</strong>
            <button type="button" aria-label="Next month" onClick={() => shift(1)} className="grid size-8 place-items-center rounded-lg hover:bg-surface-3">›</button>
          </div>
          <div className="grid grid-cols-7 text-center text-xs text-muted">{WEEKDAYS.map((d) => <span key={d} className="py-1">{d}</span>)}</div>
          <div className="grid grid-cols-7 gap-y-0.5">
            {days.map((d) => {
              const out = Number(d.slice(5, 7)) - 1 !== view.m;
              const off = min && d < min;
              const on = d === value;
              return (
                <button key={d} type="button" disabled={off} onClick={() => pick(d)} aria-label={fmtDate(d)} aria-pressed={on}
                  className={cn('h-8 rounded-lg text-[13.5px] tabular-nums transition hover:bg-surface-3 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent',
                    out && 'text-muted/60', sameWeek(d) && 'bg-brand/10', d === today && !on && 'font-bold text-brand-text ring-1 ring-brand/50',
                    on && 'bg-brand font-semibold text-white hover:bg-brand')}>
                  {Number(d.slice(8))}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between border-t border-line pt-2 text-[13px]">
            <button type="button" disabled={min && today < min} onClick={() => pick(today)} className="text-brand-text hover:underline disabled:opacity-40">Today</button>
            {!required && valid && <button type="button" onClick={() => pick('')} className="text-muted hover:text-ink">Clear</button>}
          </div>
        </Popup>
      )}
    </div>
  );
}
