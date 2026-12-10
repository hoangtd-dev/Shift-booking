import { Select } from '../../components/ui/Field.jsx';
import { fmtDate } from '../../lib/format.js';
import { leaveKey } from '../../lib/workload.js';
import { useData } from '../../state/DataContext.jsx';

const label = (h) => `${h.name} · ${fmtDate(h.startDate)}${h.endDate !== h.startDate ? ` - ${fmtDate(h.endDate)}` : ''}`;

/* Mỗi leave task = một kỳ nghỉ của staff. value: { leaveLinks: [] }, số leave task = số kỳ nghỉ đã gắn.
   Kỳ nghỉ đã được người khác / ngày khác xử lý thì không chọn lại được. */
export default function LeaveLinks({ value, onChange, entryId, taken: elsewhere = [] }) {
  const { data } = useData();
  const links = value.leaveLinks || [];
  const taken = new Set([
    ...links,
    ...elsewhere,
    ...data.emailLogs.filter((l) => l.id !== entryId).flatMap((l) => l.leaveLinks || []),
  ].map(leaveKey));
  const open = data.holidays.filter((h) => !taken.has(leaveKey(h)))
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name));

  const change = (next) => onChange({ leaveLinks: next, leave: next.length });
  const add = (key) => {
    const found = open.find((h) => leaveKey(h) === key);
    if (found) change([...links, { name: found.name, startDate: found.startDate, endDate: found.endDate }]);
  };
  const chip = (key, text, onRemove) => (
    <span key={key} className="inline-flex items-center gap-1 rounded-full bg-surface-3 px-2.5 py-0.5 text-xs">
      {text}
      <button type="button" aria-label={`Unlink ${text}`} onClick={onRemove} className="text-muted hover:text-bad">✕</button>
    </span>
  );

  return (
    <div className="flex flex-col gap-1.5">
      <Select aria-label="Link a staff leave" value="" onChange={(e) => add(e.target.value)}>
        <option value="">{open.length ? 'Link a staff leave…' : 'No unhandled leave (add it in the Leave tab)'}</option>
        {open.map((h) => <option key={leaveKey(h)} value={leaveKey(h)}>{label(h)}</option>)}
      </Select>
      <div className="flex flex-wrap gap-1.5">
        {links.map((h) => chip(leaveKey(h), label(h), () => change(links.filter((x) => x !== h))))}
      </div>
    </div>
  );
}
