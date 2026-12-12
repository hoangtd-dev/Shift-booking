import { Checkbox } from './Field.jsx';

/* Chọn cột muốn hiện. `columns`: [[id, nhãn]]; `hidden`: mảng id đang ẩn. Cột không có trong danh sách luôn hiện. */
export default function ColumnPicker({ columns, hidden, onChange }) {
  const toggle = (id, on) => onChange(on ? hidden.filter((h) => h !== id) : [...hidden, id]);
  return (
    <details className="relative">
      <summary className="inline-flex min-h-10.5 cursor-pointer list-none items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-sm font-medium hover:bg-surface-2">
        Columns{hidden.length > 0 && <span className="text-muted">({columns.length - hidden.length}/{columns.length})</span>}
      </summary>
      <div className="absolute right-0 z-20 mt-1 min-w-48 rounded-xl border border-line bg-surface p-3 shadow-lg">
        {columns.map(([id, label]) => <Checkbox key={id} label={label} checked={!hidden.includes(id)} onChange={(on) => toggle(id, on)} />)}
        {hidden.length > 0 && <button type="button" onClick={() => onChange([])} className="mt-1 text-[13px] text-brand-text hover:underline">Show all</button>}
      </div>
    </details>
  );
}
