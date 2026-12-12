import { useCallback, useId, useRef, useState } from 'react';
import { cn } from '../../lib/cn.js';
import Popup from './Popup.jsx';

const LIMIT = 30; // danh sách cuộn được
const HINT = /^(.+?)\s+(\d{4})$/; // "Parramatta 2150": tên đậm, mã bưu điện mờ

/* Ô gõ có gợi ý (thay input + datalist). Vẫn nhập tự do; gõ thì lọc gợi ý, chọn một gợi ý thì điền vào.
   value là chuỗi, onChange(ev) với ev.target.value như input thường. */
function Row({ text, q }) {
  const [, name = text, code] = text.match(HINT) || [];
  const at = q ? name.toLowerCase().indexOf(q) : -1;
  return (
    <span className="flex items-baseline justify-between gap-3">
      <span>{at >= 0 ? <>{name.slice(0, at)}<strong className="text-brand-text">{name.slice(at, at + q.length)}</strong>{name.slice(at + q.length)}</> : name}</span>
      {code && <span className="text-xs text-muted tabular-nums">{code}</span>}
    </span>
  );
}

export default function Combobox({ options, value = '', onChange, className, ...props }) {
  const id = useId();
  const field = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const close = useCallback(() => setOpen(false), []);
  const q = value.trim().toLowerCase();
  // ưu tiên bắt đầu bằng chữ đã gõ, rồi tới chứa chữ đó
  const hits = q
    ? [...options.filter((o) => o.toLowerCase().startsWith(q)), ...options.filter((o) => !o.toLowerCase().startsWith(q) && o.toLowerCase().includes(q))].slice(0, LIMIT)
    : options.slice(0, LIMIT);
  const set = (v) => onChange?.({ target: { value: v } });
  const choose = (v) => { set(v); close(); };
  const key = (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (!open) { setOpen(true); return; }
      setActive((a) => (a + (ev.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length);
    } else if (ev.key === 'Enter' && open && active >= 0 && hits[active]) { ev.preventDefault(); choose(hits[active]); }
    else if (ev.key === 'Tab') close();
  };

  return (
    <div className="relative max-w-full">
      <input ref={field} type="text" role="combobox" aria-expanded={open && hits.length > 0} aria-controls={open ? id : undefined} aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined} autoComplete="off" value={value}
        onChange={(e) => { set(e.target.value); setActive(-1); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={key}
        className={cn('min-h-10.5 w-full max-w-full rounded-[10px] border border-line bg-surface-2 py-2 pr-8 pl-3 text-[14.5px] font-normal text-ink outline-none transition hover:border-line-strong focus:border-brand focus:ring-3 focus:ring-brand/25', className)} {...props} />
      {value && (
        <button type="button" aria-label="Clear" onMouseDown={(e) => e.preventDefault()} onClick={() => { set(''); setOpen(true); field.current?.focus(); }}
          className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-surface-3 hover:text-ink">×</button>
      )}
      {open && hits.length > 0 && (
        <Popup anchor={field} onClose={close} id={id} role="listbox" className="max-h-72">
          {hits.map((o, i) => {
            return (
              <div key={o} id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => choose(o)}
                className={cn('cursor-pointer rounded-lg px-3 py-2 text-[14.5px]', i === active && 'bg-surface-3')}>
                <Row text={o} q={q} />
              </div>
            );
          })}
        </Popup>
      )}
    </div>
  );
}
