import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/cn.js';
import Popup, { RequiredProbe } from './Popup.jsx';

const pad = (n) => String(n).padStart(2, '0');
const SLOTS = Array.from({ length: 96 }, (_, i) => `${pad(Math.floor(i / 4))}:${pad((i % 4) * 15)}`); // mỗi 15 phút
const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

/* Hiểu cách gõ thông thường: 9, 930, 09:30, 9.30, 9h30, 9am, 2:15pm. Trả về "HH:MM" hoặc null. */
export function parseTime(text) {
  const m = String(text).trim().toLowerCase().match(/^(\d{1,2})(?:[:.h]?(\d{2}))?\s*(am|pm|a|p)?$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (m[3]) { if (h < 1 || h > 12) return null; h = (h % 12) + (m[3][0] === 'p' ? 12 : 0); }
  return h > 23 || min > 59 ? null : `${pad(h)}:${pad(min)}`;
}

/* Chọn giờ: gõ trực tiếp (9, 930, 2pm…) hoặc chọn trong danh sách mỗi 15 phút. value "HH:MM", onChange(ev) với ev.target.value. */
export default function TimeInput({ value = '', onChange, required, readOnly, disabled, className, ...props }) {
  const box = useRef(null);
  const field = useRef(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(null); // chữ đang gõ (null = đang hiện giá trị đã lưu)
  const close = useCallback(() => setOpen(false), []);
  const text = draft ?? value;
  const typed = parseTime(text);
  const target = typed || (/^\d{2}:\d{2}$/.test(value) ? value : '');
  const slots = target && !SLOTS.includes(target) ? [...SLOTS, target].sort() : SLOTS;
  // mục được tô: đúng giờ đang chọn / gõ; chưa có thì cuộn tới 08:00
  const focusTime = target || '08:00';

  const commit = (time) => { onChange?.({ target: { value: time } }); setDraft(null); };
  const settle = () => { // rời ô hoặc Enter: gõ hợp lệ thì lưu, sai thì quay lại giá trị cũ
    if (draft !== null) { if (typed) commit(typed); else if (draft.trim() === '' && !required) commit(''); else setDraft(null); }
  };
  useEffect(() => { if (!open) setDraft(null); }, [open]);

  return (
    <div ref={box} className="relative max-w-full">
      <input ref={field} type="text" inputMode="numeric" placeholder="hh:mm" autoComplete="off" readOnly={readOnly} disabled={disabled}
        value={text} aria-invalid={draft !== null && !typed && draft.trim() !== ''}
        onFocus={(e) => { if (!readOnly) { setOpen(true); e.target.select(); } }} onChange={(e) => { setDraft(e.target.value); setOpen(true); }}
        onBlur={() => { if (!open) settle(); }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && open) { e.preventDefault(); settle(); close(); }
          else if (e.key === 'ArrowDown' && !open) setOpen(true);
          else if (e.key === 'Tab') { settle(); close(); }
        }}
        className={cn('min-h-10.5 w-full max-w-full rounded-[10px] border border-line bg-surface-2 py-2 pr-9 pl-3 text-[14.5px] font-normal text-ink tabular-nums outline-none transition',
          'hover:border-line-strong focus:border-brand focus:ring-3 focus:ring-brand/25 aria-invalid:border-bad disabled:opacity-60', readOnly && 'cursor-default', className)} {...props} />
      <svg viewBox="0 0 24 24" aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 fill-none stroke-current stroke-2 text-muted [stroke-linecap:round] [stroke-linejoin:round]"><path d="M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z" /></svg>
      <RequiredProbe required={required} value={value} />
      {open && (
        <Popup anchor={box} onClose={() => { settle(); close(); }} role="listbox" aria-label="Times" className="p-1">
          {slots.map((t) => (
            <div key={t} role="option" aria-selected={t === target} onMouseDown={(e) => e.preventDefault()} onClick={() => { commit(t); close(); }}
              ref={(el) => t === focusTime && el?.scrollIntoView({ block: 'center' })}
              className={cn('cursor-pointer rounded-lg px-3 py-1.5 text-[14.5px] tabular-nums hover:bg-surface-3', t === target && 'bg-brand/15 font-semibold text-brand-text')}>
              {t}
            </div>
          ))}
        </Popup>
      )}
    </div>
  );
}
