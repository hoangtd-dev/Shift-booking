import { useState } from 'react';
import { cn } from '../../lib/cn.js';
import DateInput from './DateInput.jsx';

const CONTROL = 'min-h-10.5 max-w-full rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-[14.5px] font-normal text-ink ' +
  'outline-none transition hover:border-line-strong focus:border-brand focus:ring-3 focus:ring-brand/25';

// Tên hiển thị của một ô không hợp lệ: nhãn của Field (label) hoặc legend của nhóm (fieldset)
const nameOf = (el) => {
  const box = el.closest('fieldset, label');
  if (box?.tagName === 'FIELDSET') return box.querySelector('legend')?.textContent.trim() || 'a field';
  const own = [...(box?.childNodes || [])].find((n) => n.nodeType === 3 && n.textContent.trim());
  return (own?.textContent || el.getAttribute('aria-label') || 'a field').trim();
};

/* Biểu mẫu tự báo lỗi: thiếu hoặc sai ô nào thì liệt kê tên ô đó ngay trong form (không dùng bong bóng mặc định của trình duyệt,
   vì bong bóng không hiện được ở các ô chọn tuỳ biến), rồi đưa con trỏ tới ô lỗi đầu tiên. */
export function FormRow({ className, onSubmit, onChange, children, ...props }) {
  const [problems, setProblems] = useState([]);
  const submit = (ev) => {
    const form = ev.currentTarget;
    if (form.checkValidity()) { setProblems([]); return onSubmit?.(ev); }
    ev.preventDefault();
    const bad = [...form.elements].filter((el) => el.willValidate && !el.validity.valid);
    const seen = new Set();
    setProblems(bad.map((el) => {
      const name = nameOf(el);
      if (seen.has(name)) return null;
      seen.add(name);
      return el.validity.valueMissing || el.getAttribute('aria-hidden') ? `${name} is required` : `${name}: ${el.validationMessage}`;
    }).filter(Boolean));
    const first = bad[0];
    const target = first.getAttribute('aria-hidden') ? first.closest('fieldset, .relative')?.querySelector('button, input:not([aria-hidden])') : first;
    target?.focus();
    return undefined;
  };
  return (
    <form noValidate className={cn('flex flex-wrap items-end gap-3', className)} onSubmit={submit} onClick={() => problems.length && setProblems([])} onKeyDown={() => problems.length && setProblems([])} onChange={onChange} {...props}>
      {children}
      {problems.length > 0 && (
        <p role="alert" className="basis-full rounded-lg border border-bad/40 bg-bad/10 px-3 py-2 text-[13px] text-bad">
          Please complete: {problems.join(' · ')}.
        </p>
      )}
    </form>
  );
}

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

// Hiện đúng ngày đang chọn (mặc định hôm nay); lịch tô cả tuần chứa ngày đó
export const WeekInput = ({ date, onPick }) => (
  <label className="flex items-center gap-2 text-[13px] text-muted">
    Week <DateInput weekRow required value={date} onChange={(e) => onPick(e.target.value)} />
  </label>
);
