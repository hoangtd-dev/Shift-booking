import { cn } from '../../lib/cn.js';
import DateInput from './DateInput.jsx';

const CONTROL = 'min-h-10.5 max-w-full rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-[14.5px] font-normal text-ink ' +
  'outline-none transition hover:border-line-strong focus:border-brand focus:ring-3 focus:ring-brand/25';

export const FormRow = ({ className, ...props }) => <form className={cn('flex flex-wrap items-end gap-3', className)} {...props} />;

export const Field = ({ label, className, children }) => (
  <label className={cn('flex flex-col gap-1.5 text-xs font-medium text-muted max-[800px]:flex-[1_1_140px]', className)}>
    {label}
    {children}
  </label>
);

export const Checkbox = ({ label, checked, onChange, disabled }) => (
  <label className={cn('flex min-h-10.5 items-center gap-1.5 text-xs font-medium text-muted', disabled && 'opacity-50')}>
    <input type="checkbox" className="size-4 accent-brand" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
);

export const Input = ({ className, ...props }) => <input type="text" className={cn(CONTROL, className)} {...props} />;

export { default as Select } from './Select.jsx';
export { default as DateInput } from './DateInput.jsx';
export { default as Combobox } from './Combobox.jsx';
export { default as TimeInput } from './TimeInput.jsx';
export { default as MultiSelect } from './MultiSelect.jsx';

export const Textarea = (props) => (
  <textarea className={cn(CONTROL, 'mb-2.5 min-h-30 w-full resize-y font-mono text-[12.5px]')} {...props} />
);

export const FileInput = (props) => (
  <input type="file" accept=".json,.csv,.txt"
    className="max-w-full text-[13px] text-muted file:mr-2.5 file:cursor-pointer file:rounded-lg file:border file:border-line-strong file:bg-surface-3 file:px-3 file:py-1.5 file:text-ink"
    {...props} />
);

export const WeekInput = ({ week, onPick }) => (
  <label className="flex items-center gap-2 text-[13px] text-muted">
    Week <DateInput weekRow required value={week} onChange={(e) => onPick(e.target.value)} />
  </label>
);
