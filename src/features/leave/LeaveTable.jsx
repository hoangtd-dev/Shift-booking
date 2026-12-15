import { useState } from 'react';
import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import { DateInput, Input } from '../../components/ui/Field.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import { mergeHolidays } from '../../lib/merge.js';
import Badge from '../../components/ui/Badge.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { fmtDate, todayDate, updatedLabel } from '../../lib/format.js';
import { normName } from '../../lib/names.js';
import { useData } from '../../state/DataContext.jsx';

const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

function Status({ holiday: { startDate, endDate } }) {
  const today = todayDate();
  if (startDate > today) return <Badge tone="brand">Upcoming · in {daysBetween(today, startDate)} day(s)</Badge>;
  return endDate >= today
    ? <Badge tone="bad">On leave · {daysBetween(today, endDate) + 1} day(s) left</Badge>
    : <Badge>Past</Badge>;
}

export default function LeaveTable({ term, canEdit, canRemove, status }) {
  const { data, commit } = useData();
  const [draft, setDraft] = useState(null); // dòng đang sửa: { original, startDate, endDate }
  const list = data.holidays
    .filter((x) => normName(x.name).includes(normName(term)))
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name, 'vi'));
  if (!list.length) return <Empty>{data.holidays.length ? 'No matching leave.' : 'No leave records yet.'}</Empty>;

  const remove = async (holiday) => {
    if (await confirmDialog({ title: 'Delete leave?', message: `Delete leave of ${holiday.name}?` }) && commit({ holidays: data.holidays.filter((y) => y !== holiday) })) status.ok('Leave deleted.');
  };
  const editing = (x) => draft?.original === x;
  const save = () => {
    const { original, ...changes } = draft;
    if (changes.endDate < changes.startDate || !changes.startDate) return status.error('The end date must not be before the start date.');
    const others = data.holidays.filter((y) => y !== original);
    if (commit({ holidays: mergeHolidays(others, [{ ...original, ...changes }]).list })) {
      setDraft(null);
      status.ok('Changes saved.');
    }
  };
  const dateCell = (x, key, label) => (editing(x)
    ? <DateInput aria-label={label} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
    : fmtDate(x[key]));
  const columns = [
    { header: 'Staff member', sticky: 'left', cell: (x) => <strong>{x.name}</strong> },
    { header: 'From date', cell: (x) => dateCell(x, 'startDate', 'From date') },
    { header: 'To date', cell: (x) => dateCell(x, 'endDate', 'To date') },
    { header: 'Days', cell: (x) => daysBetween(x.startDate, x.endDate) + 1 },
    { header: 'Status', cell: (x) => <Status holiday={x} /> },
    { header: 'Updated by', cell: (x) => updatedLabel(x) },
    {
      header: 'Actions',
      sticky: 'right',
      cell: (x) => (
        <div className="flex justify-end gap-2">
          {editing(x) ? (
            <>
              <IconButton icon="save" label="Save" variant="success" onClick={save} />
              <IconButton icon="cancel" label="Cancel" onClick={() => { setDraft(null); status.clear(); }} />
            </>
          ) : canEdit && (
            <IconButton icon="edit" label={`Edit leave of ${x.name}`}
              onClick={() => { status.clear(); setDraft({ original: x, startDate: x.startDate, endDate: x.endDate }); }} />
          )}
          {canRemove && <IconButton icon="delete" label="Delete leave" variant="danger" onClick={() => remove(x)} />}
        </div>
      ),
    },
  ];
  return <DataTable columns={canEdit ? columns : columns.slice(0, -1)} rows={list} rowKey={(x, i) => `${x.name}|${x.startDate}|${i}`} />;
}
