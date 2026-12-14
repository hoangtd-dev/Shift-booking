import { cn } from '../../lib/cn.js';
import { RequiredProbe } from './Popup.jsx';

const VARIANTS = {
  day: { box: 'grid grid-cols-7 gap-2 max-[800px]:grid-cols-4', item: 'rounded-[10px] bg-surface-2 py-2.5 text-center text-[13.5px]' },
  compact: { box: 'flex flex-wrap gap-1.5', item: 'min-w-16 rounded-[10px] bg-surface-2 px-3 py-2 text-center text-[13.5px]' },
  pill: { box: 'flex flex-wrap gap-1.5', item: 'rounded-full px-3 py-1 text-xs' },
};

/* Các nút bật/tắt chọn nhiều. options: [[value, label]] */
export default function ToggleGroup({ legend, options, selected, onChange, variant = 'day', className, required }) {
  const style = VARIANTS[variant];
  const toggle = (value, on) =>
    onChange(options.map(([v]) => v).filter((v) => (v === value ? on : selected.includes(v))));
  return (
    <fieldset className={cn('relative min-w-0', className)}>
      {legend && <legend className="mb-1.5 text-xs font-medium text-muted">{legend}</legend>}
      <div className={style.box}>
        {options.map(([value, label]) => (
          <label key={value} className="relative">
            <input type="checkbox" className="peer sr-only" checked={selected.includes(value)}
              onChange={(e) => toggle(value, e.target.checked)} />
            <span className={cn(style.item,
              'block cursor-pointer border border-line-strong font-semibold text-muted transition hover:text-ink',
              'peer-checked:border-brand peer-checked:bg-brand/15 peer-checked:text-brand-text peer-focus-visible:outline-2 peer-focus-visible:outline-brand')}>
              {label}
            </span>
          </label>
        ))}
      </div>
      <RequiredProbe required={required} value={selected.length ? 'x' : ''} />
    </fieldset>
  );
}
