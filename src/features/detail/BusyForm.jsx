import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { TimeInput } from '../../components/ui/Field.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import ToggleGroup from '../../components/ui/ToggleGroup.jsx';
import { isOvernight, restOfDay } from '../../lib/busy.js';
import { DAYS } from '../../lib/format.js';

const blank = () => ({ start: '', end: '' });
const SHORT = DAYS.map((d) => d.slice(0, 3));
const PRESETS = [['Weekdays', [0, 1, 2, 3, 4]], ['Weekend', [5, 6]], ['All', [0, 1, 2, 3, 4, 5, 6]]];
const isAllDay = (r) => r.start === '00:00' && r.end === '00:00';

/* Form thêm / sửa giờ bận. day = null: thêm mới; có day: sửa ngày đó (entries là các giờ đang có).
   Hai cách nhập: giờ bận, hoặc chỉ giờ rảnh (app tự tính phần còn lại của ngày là bận).
   onSave({ days, ranges, replace }): replace = thay toàn bộ giờ của các ngày đã chọn. */
export default function BusyForm({ day, entries, canRemove, onSave, onCancel }) {
  const editing = day !== null;
  const [days, setDays] = useState(editing ? [day] : []);
  const [mode, setMode] = useState('busy');
  const [rows, setRows] = useState(() => (editing ? entries.map((u) => ({ start: u.start, end: u.end, kept: true })) : [blank()]));
  const [error, setError] = useState('');
  const free = mode === 'free';
  const change = (i, changes) => setRows(rows.map((r, n) => (n === i ? { ...r, ...changes } : r)));
  const filled = rows.filter((r) => r.start && r.end);

  // đổi cách nhập thì đổi luôn các khoảng đã điền sang phần bù
  const switchMode = (next) => {
    if (next === mode) return;
    const convertible = filled.length && (filled.every(isAllDay) || !filled.some(isOvernight));
    const rest = convertible ? restOfDay(filled) : [];
    setRows(rest.length ? rest : [blank()]);
    setMode(next);
    setError('');
  };

  const submit = (ev) => {
    ev.preventDefault();
    if (!days.length) return setError('Select at least one day.');
    if (rows.some((r) => !r.start || !r.end)) return setError('Fill in both times of every row.');
    let ranges = rows.map(({ start, end }) => ({ start, end }));
    if (free) {
      if (ranges.some((r) => !isAllDay(r) && isOvernight(r))) return setError('A free time must end after it starts (use 00:00 for midnight).');
      ranges = restOfDay(ranges);
    }
    return setError(onSave({ days, ranges, replace: editing || free }) || '');
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {(canRemove || !editing) && (
        <div>
          <ToggleGroup legend={editing ? 'Apply to' : 'Days'} variant="compact" options={SHORT.map((d, i) => [i, d])} selected={days} onChange={setDays} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PRESETS.map(([label, list]) => <Button key={label} size="sm" variant="ghost" onClick={() => setDays(list)}>{label}</Button>)}
          </div>
        </div>
      )}

      {(canRemove || !editing) && (
        <div>
          <Segmented label="How to enter" options={[['busy', 'Busy'], ['free', 'Free only']]} value={mode} onChange={switchMode} />
          {free && <p className="text-[13px] text-muted">Enter when they can work; the rest of the day is saved as busy.</p>}
        </div>
      )}

      <div className="flex flex-col gap-2">
        {rows.map((r, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <div className="w-32"><TimeInput aria-label={`From ${i + 1}`} value={r.start} onChange={(e) => change(i, { start: e.target.value })} /></div>
            <span className="text-muted">to</span>
            <div className="w-32"><TimeInput aria-label={`To ${i + 1}`} value={r.end} onChange={(e) => change(i, { end: e.target.value })} /></div>
            {rows.length > 1 && (canRemove || !r.kept) && <IconButton icon="delete" label={`Remove time ${i + 1}`} variant="ghost" onClick={() => setRows(rows.filter((_, n) => n !== i))} />}
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setRows([...rows, blank()])}>＋ Add time</Button>
          {!free && <Button size="sm" variant="ghost" onClick={() => setRows([{ start: '00:00', end: '00:00' }])}>All day</Button>}
        </div>
      </div>

      {error && <p role="alert" className="text-[13px] text-bad">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary">{editing ? 'Save changes' : 'Add busy time'}</Button>
      </div>
    </form>
  );
}
