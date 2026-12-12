import { useCallback, useId, useRef, useState } from 'react';
import { cn } from '../../lib/cn.js';
import Popup, { Chevron, RequiredProbe, TRIGGER, Tick } from './Popup.jsx';

/* Ô chọn một giá trị (thay <select>). Cùng cách dùng: options [[value, nhãn]], value, onChange(ev) với ev.target.value là chuỗi. */
export default function Select({ options = [], value, onChange, placeholder = 'Select…', required, disabled, className, ...props }) {
  const id = useId();
  const anchor = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  const current = options.findIndex(([v]) => String(v) === String(value ?? ''));
  const label = current >= 0 ? options[current][1] : '';

  const pick = (i) => {
    close();
    if (i !== current) onChange?.({ target: { value: String(options[i][0]) } });
    anchor.current?.focus();
  };
  const show = () => { setActive(Math.max(0, current)); setOpen(true); };
  const key = (ev) => {
    if (disabled) return;
    const move = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
    if (!open) {
      if (move || ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); show(); }
      return;
    }
    if (move) { ev.preventDefault(); setActive((a) => (a + move + options.length) % options.length); }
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
          {options.map(([v, l], i) => (
            <div key={v} id={`${id}-${i}`} role="option" aria-selected={i === current} onMouseEnter={() => setActive(i)} onClick={() => pick(i)}
              ref={(el) => i === active && el?.scrollIntoView({ block: 'nearest' })}
              className={cn('flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-[14.5px]',
                i === active && 'bg-surface-3', i === current && 'font-semibold text-brand-text')}>
              <span>{l}</span>{i === current && <Tick />}
            </div>
          ))}
        </Popup>
      )}
    </div>
  );
}
