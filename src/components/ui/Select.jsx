import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { cn } from '../../lib/cn.js';
import Popup, { Chevron, RequiredProbe, TRIGGER, Tick } from './Popup.jsx';

/* Ô chọn một giá trị (thay <select>). Cùng cách dùng: options [[value, nhãn]], value, onChange(ev) với ev.target.value là chuỗi.
   searchable: có ô gõ tên để lọc ở đầu danh sách. */
export default function Select({ options = [], value, onChange, placeholder = 'Select…', searchable, required, disabled, className, ...props }) {
  const id = useId();
  const anchor = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState('');
  const search = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  // khớp không phân biệt hoa thường và dấu
  const plain = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
  const list = searchable && query ? options.filter(([, l]) => plain(l).includes(plain(query.trim()))) : options;
  // hộp thả ẩn cho tới khi định vị xong nên đưa con trỏ vào ô tìm ở khung hình kế tiếp
  useEffect(() => {
    if (!open || !searchable) return undefined;
    const frame = requestAnimationFrame(() => search.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [open, searchable]);
  const current = options.findIndex(([v]) => String(v) === String(value ?? ''));
  const label = current >= 0 ? options[current][1] : '';

  const pick = (i) => {
    if (!list[i]) return;
    close();
    if (String(list[i][0]) !== String(value ?? '')) onChange?.({ target: { value: String(list[i][0]) } });
    anchor.current?.focus();
  };
  const show = () => { setQuery(''); setActive(Math.max(0, current)); setOpen(true); };
  const key = (ev) => {
    if (disabled) return;
    const move = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
    if (!open) {
      if (move || ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); show(); }
      return;
    }
    if (move) { ev.preventDefault(); setActive((a) => (list.length ? (a + move + list.length) % list.length : 0)); }
    else if (searchable && ev.key === 'Enter') { ev.preventDefault(); pick(active); }
    else if (searchable) { if (ev.key === 'Tab') close(); } // các phím còn lại để gõ vào ô tìm
    else if (ev.key === 'Home') { ev.preventDefault(); setActive(0); }
    else if (ev.key === 'End') { ev.preventDefault(); setActive(options.length - 1); }
    else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(active); }
    else if (ev.key === 'Tab') close();
    else if (ev.key.length === 1) { // gõ chữ đầu để nhảy tới mục
      const at = options.findIndex(([, l], i) => i > active && String(l).toLowerCase().startsWith(ev.key.toLowerCase()));
      const first = at >= 0 ? at : options.findIndex(([, l]) => String(l).toLowerCase().startsWith(ev.key.toLowerCase()));
      if (first >= 0) setActive(first);
    }
  };

  return (
    <div className="relative max-w-full">
      <button ref={anchor} type="button" disabled={disabled} role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined} onClick={() => (open ? close() : show())} onKeyDown={key}
        className={cn(TRIGGER, className)} {...props}>
        <span className={cn('truncate', !label && 'text-muted')}>{label || placeholder}</span>
        <Chevron open={open} />
      </button>
      <RequiredProbe required={required} value={label ? String(value) : ''} />
      {open && (
        <Popup anchor={anchor} onClose={close} id={id} role="listbox">
          {searchable && (
            <div className="sticky -top-1 z-10 -mx-1 -mt-1 mb-1 border-b border-line bg-surface p-2">
              <input ref={search} type="text" aria-label="Search" placeholder="Type a name…" value={query} autoComplete="off"
                onChange={(e) => { setQuery(e.target.value); setActive(0); }} onKeyDown={key}
                className="w-full rounded-lg border border-line bg-surface-2 px-3 py-1.5 text-[14.5px] text-ink outline-none focus:border-brand" />
            </div>
          )}
          {!list.length && <p className="px-3 py-2 text-[13px] text-muted">No match.</p>}
          {list.map(([v, l], i) => (
            <div key={v} id={`${id}-${i}`} role="option" aria-selected={String(v) === String(value ?? '')} onMouseEnter={() => setActive(i)} onClick={() => pick(i)}
              ref={(el) => i === active && el?.scrollIntoView({ block: 'nearest' })}
              className={cn('flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-[14.5px]',
                i === active && 'bg-surface-3', String(v) === String(value ?? '') && 'font-semibold text-brand-text')}>
              <span>{l}</span>{String(v) === String(value ?? '') && <Tick />}
            </div>
          ))}
        </Popup>
      )}
    </div>
  );
}
