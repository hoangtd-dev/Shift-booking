import IconButton from '../../components/ui/IconButton.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { dayOf, frequencyLabel, staffNames, timeRange, updatedLabel } from '../../lib/format.js';
import { swapOf } from '../../lib/swap.js';
import { useData } from '../../state/DataContext.jsx';

export default function ScheduleTable({ shifts, onDelete }) {
  const { data } = useData();
  if (!shifts.length) {
    return <Empty>{data.shifts.length ? 'This staff member has no shifts.'
      : 'No shifts saved yet. Only recurring shifts with status Published, Cancelled, Approved or Invoiced are taken.'}</Empty>;
  }
  const columns = [
    { header: 'Time', cell: timeRange },
    { header: 'Staff member', cell: staffNames },
    { header: 'Status', cell: (s) => s.statusLabel },
    { header: 'Address', cell: (s) => s.eventScheduleAddress },
    { header: 'Type', cell: (s) => s.clientType },
    { header: 'Repeats', cell: frequencyLabel },
    { header: 'Swap', cell: (s) => (swapOf(s) === 'possible' ? 'Possible' : 'Impossible') },
    { header: 'Updated by', cell: (s) => updatedLabel(s) },
    ...(onDelete ? [{ header: 'Actions', cell: (s) => <IconButton icon="delete" label="Delete shift" variant="danger" onClick={() => onDelete(s)} /> }] : []),
  ];
  return <DataTable columns={columns} rows={shifts} rowKey={(s, i) => `${s.id}|${s.originalShiftStart}|${i}`} groupOf={dayOf} />;
}
