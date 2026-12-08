import Button from '../../components/ui/Button.jsx';
import { Field, Input } from '../../components/ui/Field.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import { periodLabel, periodRange, shiftPeriod } from './period.js';
import { todayDate } from '../../lib/format.js';

/* period: { mode: 'week' | 'month' | 'custom', date, from, to } */
export default function PeriodPicker({ period, onChange }) {
  const { mode, date, from, to } = period;
  // chuyển sang Custom thì bắt đầu từ đúng khoảng đang xem
  const changeMode = (next) => {
    if (next !== 'custom') return onChange({ ...period, mode: next });
    const [a, b] = mode === 'custom' ? [from, to] : periodRange(mode, date);
    return onChange({ ...period, mode: next, from: a, to: b });
  };
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="-mb-3.5">
        <Segmented options={[['week', 'Week'], ['month', 'Month'], ['custom', 'Custom']]} value={mode} onChange={changeMode} />
      </div>
      {mode === 'custom' ? (
        <>
          <Field label="From"><Input type="date" value={from} onChange={(e) => e.target.value && onChange({ ...period, from: e.target.value })} /></Field>
          <Field label="To"><Input type="date" value={to} onChange={(e) => e.target.value && onChange({ ...period, to: e.target.value })} /></Field>
        </>
      ) : (
        <div className="flex items-center gap-2">
          <Button aria-label="Previous" onClick={() => onChange({ ...period, date: shiftPeriod(mode, date, -1) })}>‹</Button>
          <strong className="min-w-48 text-center">{periodLabel(mode, date)}</strong>
          <Button aria-label="Next" onClick={() => onChange({ ...period, date: shiftPeriod(mode, date, 1) })}>›</Button>
          <Button onClick={() => onChange({ ...period, date: todayDate() })}>Today</Button>
        </div>
      )}
    </div>
  );
}
