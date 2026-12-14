import { useCallback, useId, useRef, useState } from 'react';
import { cn } from '../../lib/cn.js';
import Badge from './Badge.jsx';
import Popup, { Chevron, TRIGGER } from './Popup.jsx';

/* Ô chọn nhiều giá trị. options [[value, nhãn]], selected [value], onChange([value]) giữ đúng thứ tự của options.
   Ô hiện các lựa chọn dạng badge (tối đa 2 + "+N"); bấm để mở danh sách có tích chọn. */
export default function MultiSelect({ legend, options, selected, onChange, placeholder = 'None', block, className, 'aria-label': ariaLabel }) {
  const id = useId();
  const anchor = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  const chosen = options.filter(([v]) => selected.includes(v));
  const toggle = (v) => onChange(options.map(([x]) => x).filter((x) => (x === v ? !selected.includes(v) : selected.includes(x))));
  const key = (ev) => {
    const move = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
    if (!open) { if (move || ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setActive(0); setOpen(true); } return; }
    if (move) { ev.preventDefault(); setActive((a) => (a + move + options.length) % options.length); }
    else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(options[active][0]); }
    else if (ev.key === 'Tab') close();
  };

  return (
    <div className={cn('min-w-0', className)}>
      {legend && <div id={`${id}-legend`} className="mb-1.5 text-xs font-medium text-muted">{legend}</div>}
      <div className={cn('relative max-w-full min-w-44 align-top', block ? 'block' : 'inline-block')}>
        <button ref={anchor} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined}
          aria-labelledby={legend ? `${id}-legend` : undefined} aria-label={legend ? undefined : ariaLabel}
          aria-activedescendant={open ? `${id}-${active}` : undefined} onClick={() => setOpen((o) => !o)} onKeyDown={key} className={TRIGGER}>
          <span className="flex min-w-0 items-center gap-1.5">
            {chosen.length === 0 && <span className="text-muted">{placeholder}</span>}
            {chosen.slice(0, 2).map(([v, l]) => <Badge key={v} tone="brand" className="truncate">{l}</Badge>)}
            {chosen.length > 2 && <Badge>+{chosen.length - 2}</Badge>}
          </span>
          <Chevron open={open} />
        </button>
        {open && (
          <Popup anchor={anchor} onClose={close} id={id} role="listbox" aria-multiselectable="true">
            {options.map(([v, l], i) => {
              const on = selected.includes(v);
              return (
                <div key={v} id={`${id}-${i}`} role="option" aria-selected={on} onMouseEnter={() => setActive(i)} onClick={() => toggle(v)}
                  className={cn('flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[14.5px]', i === active && 'bg-surface-3')}>
                  <span className={cn('grid size-4.5 shrink-0 place-items-center rounded-[5px] border', on ? 'border-brand bg-brand text-white' : 'border-line-strong')}>
                    {on && <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5 fill-none stroke-current stroke-[3] [stroke-linecap:round] [stroke-linejoin:round]"><path d="M5 13l4 4L19 7" /></svg>}
                  </span>
                  <span className={cn(on && 'font-semibold')}>{l}</span>
                </div>
              );
            })}
            {chosen.length > 0 && (
              <button type="button" onClick={() => onChange([])} className="mt-1 w-full rounded-lg border-t border-line px-3 py-2 text-left text-[13px] text-muted hover:text-ink">Clear selection</button>
            )}
          </Popup>
        )}
      </div>
    </div>
  );
}
