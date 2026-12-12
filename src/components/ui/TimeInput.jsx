import { useCallback, useRef, useState } from 'react';
import { cn } from '../../lib/cn.js';
import Popup, { RequiredProbe, TRIGGER } from './Popup.jsx';

const pad = (n) => String(n).padStart(2, '0');
const HOURS = Array.from({ length: 24 }, (_, h) => h);
const STEP = 5;

/* Chọn giờ HH:MM (thay input type="time"): hai cột giờ và phút. Cách dùng như input: value "HH:MM", onChange(ev) với ev.target.value. */
export default function TimeInput({ value = '', onChange, required, readOnly, disabled, className, ...props }) {
  const anchor = useRef(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [h, m] = /^\d{2}:\d{2}$/.test(value) ? [Number(value.slice(0, 2)), Number(value.slice(3))] : [null, null];
  // giữ cả phút lẻ đang có (vd 09:07) để không mất dữ liệu cũ
  const minutes = [...new Set([...Array.from({ length: 60 / STEP }, (_, i) => i * STEP), ...(m === null ? [] : [m])])].sort((a, b) => a - b);
  const set = (hour, minute) => onChange?.({ target: { value: `${pad(hour)}:${pad(minute)}` } });
  const locked = readOnly || disabled;
  const see = (on) => (el) => on && el?.scrollIntoView({ block: 'center' });

  const cell = (on, label, onClick) => (
    <button key={label} type="button" ref={see(on)} onClick={onClick}
      className={cn('block w-full rounded-lg px-3 py-1.5 text-center text-[14.5px] tabular-nums hover:bg-surface-3', on && 'bg-brand/15 font-semibold text-brand-text')}>
      {label}
    </button>
  );

  return (
    <div className="relative max-w-full">
      <button ref={anchor} type="button" disabled={disabled} aria-haspopup="dialog" aria-expanded={open} onClick={() => !locked && setOpen((o) => !o)}
        className={cn(TRIGGER, 'tabular-nums', readOnly && 'cursor-default', className)} {...props}>
        <span className={cn(h === null && 'text-muted')}>{h === null ? '--:--' : `${pad(h)}:${pad(m)}`}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current stroke-2 text-muted [stroke-linecap:round] [stroke-linejoin:round]"><path d="M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z" /></svg>
      </button>
      <RequiredProbe required={required} value={h === null ? '' : value} />
      {open && (
        <Popup anchor={anchor} onClose={close} role="dialog" aria-label="Choose time" className="w-44 p-0">
          <div className="grid grid-cols-2 divide-x divide-line">
            <div className="max-h-64 overflow-auto p-1" role="listbox" aria-label="Hour">{HOURS.map((x) => cell(x === h, pad(x), () => set(x, m ?? 0)))}</div>
            <div className="max-h-64 overflow-auto p-1" role="listbox" aria-label="Minute">{minutes.map((x) => cell(x === m, pad(x), () => { set(h ?? 9, x); close(); }))}</div>
          </div>
        </Popup>
      )}
    </div>
  );
}
