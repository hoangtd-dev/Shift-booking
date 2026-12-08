import { cn } from '../../lib/cn.js';

export default function Segmented({ options, value, onChange }) {
  return (
    <div className="mb-3.5 inline-flex gap-0.5 rounded-xl border border-line bg-surface-2 p-0.5">
      {options.map(([v, label]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}
          className={cn('rounded-lg px-3.5 py-1 font-medium', v === value ? 'bg-brand/15 text-brand-text' : 'text-muted')}>
          {label}
        </button>
      ))}
    </div>
  );
}
