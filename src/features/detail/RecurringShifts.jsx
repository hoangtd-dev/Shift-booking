import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import { useCan } from '../../auth/SessionContext.jsx';
import Card from '../../components/ui/Card.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { DateInput, Input, Select } from '../../components/ui/Field.jsx';
import { addDays, weekdayOf } from '../../lib/dates.js';
import { shiftOwnedBy } from '../../lib/employees.js';
import { FREQUENCY_OPTIONS, dayOf, suburb, timeRange } from '../../lib/format.js';
import { SWAP_OPTIONS, swapOf } from '../../lib/swap.js';
import { frequencyOf, patternKey, uniqueShifts } from '../../lib/recurrence.js';
import { buildMatcher } from '../../lib/names.js';
import AddShiftForm from '../schedule/AddShiftForm.jsx';
import { useData } from '../../state/DataContext.jsx';

const weekday = (s) => weekdayOf(s.originalShiftStart.slice(0, 10));

export default function RecurringShifts({ employee }) {
  const { data, commit } = useData();
  const { edit, remove: canRemove } = useCan('staff');
  const list = uniqueShifts(data.shifts)
    .filter(shiftOwnedBy(data.employees, employee))
    .sort((a, b) => weekday(a) - weekday(b) || a.originalShiftStart.slice(11).localeCompare(b.originalShiftStart.slice(11)));

  // Đổi chu kỳ / ngày mốc: gom các bản của ca đó thành 1 bản duy nhất
  const update = (shift, changes) => {
    const key = patternKey(shift);
    commit({ shifts: data.shifts.filter((s) => patternKey(s) !== key).concat({ ...shift, ...changes }) });
  };
  // Xóa cả ca lặp lại của người này; ca làm chung thì chỉ gỡ người này ra
  const removeShift = async (shift) => {
    if (!await confirmDialog({ title: 'Delete shift?', message: `Delete the ${dayOf(shift)} ${timeRange(shift)} shift of ${employee.userName}? All its repeats are removed.` })) return;
    const key = patternKey(shift);
    const match = buildMatcher(data.employees);
    commit({
      shifts: data.shifts.flatMap((s) => {
        if (patternKey(s) !== key) return [s];
        const others = s.eventResources.filter((r) => !match(r.userFullName).includes(employee));
        return others.length ? [{ ...s, eventResources: others }] : [];
      }),
    });
  };
  const moveTo = (shift, date) => {
    const length = (Date.parse(shift.originalShiftEnd.slice(0, 10)) - Date.parse(shift.originalShiftStart.slice(0, 10))) / 86400000;
    update(shift, {
      originalShiftStart: `${date}T${shift.originalShiftStart.slice(11)}`,
      originalShiftEnd: `${addDays(date, length)}T${shift.originalShiftEnd.slice(11)}`,
    });
  };

  const columns = [
    { header: 'Day', cell: (s) => <strong>{dayOf(s)}</strong> },
    { header: 'Time', cell: timeRange },
    { header: 'Area', cell: (s) => suburb(s.eventScheduleAddress) || '—' },
    { header: 'Status', cell: (s) => s.statusLabel },
    {
      header: 'Repeats',
      cell: (s) => <Select aria-label="Repeats" disabled={!edit} options={FREQUENCY_OPTIONS} value={frequencyOf(s)}
        onChange={(e) => update(s, { frequency: e.target.value })} />,
    },
    {
      header: 'Swap shift',
      cell: (s) => <Select aria-label="Swap shift" disabled={!edit} options={SWAP_OPTIONS} value={swapOf(s)}
        onChange={(e) => update(s, { swap: e.target.value })} />,
    },
    {
      header: 'Starting from',
      cell: (s) => (frequencyOf(s) === 'weekly' ? '—' : <DateInput aria-label="Starting from" disabled={!edit}
        value={s.originalShiftStart.slice(0, 10)} onChange={(e) => { if (e.target.value) moveTo(s, e.target.value); }} />),
    },
    ...(canRemove ? [{
      header: 'Actions',
      cell: (s) => <IconButton icon="delete" label={`Delete ${dayOf(s)} ${timeRange(s)} shift`} variant="danger" onClick={() => removeShift(s)} />,
    }] : []),
  ];
  return (
    <Card title="Recurring shifts">
      {edit && <AddShiftForm defaultWho={employee.userName} onAdded={() => {}} />}
      {list.length
        ? <DataTable columns={columns} rows={list} rowKey={(s) => patternKey(s)} />
        : <p className="text-[13px] text-muted">No shifts yet.</p>}
    </Card>
  );
}
