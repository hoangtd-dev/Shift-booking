import Button from '../../components/ui/Button.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { dayOf, frequencyLabel, staffNames, timeRange } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';

export default function ScheduleTable({ shifts, onDelete }) {
  const { data } = useData();
  if (!shifts.length) {
    return <Empty>{data.shifts.length ? 'Nhân viên này không có ca nào.'
      : 'Chưa có ca nào được lưu. Chỉ ca lặp lại có trạng thái Published, Cancelled, Approved hoặc Invoiced mới được lấy.'}</Empty>;
  }
  const columns = [
    { header: 'Giờ', cell: timeRange },
    { header: 'Nhân viên', cell: staffNames },
    { header: 'Trạng thái', cell: (s) => s.statusLabel },
    { header: 'Địa chỉ', cell: (s) => s.eventScheduleAddress },
    { header: 'Loại', cell: (s) => s.clientType },
    { header: 'Lặp lại', cell: frequencyLabel },
    ...(onDelete ? [{ header: 'Thao tác', cell: (s) => <Button size="sm" variant="danger" onClick={() => onDelete(s)}>Xóa</Button> }] : []),
  ];
  return <DataTable columns={columns} rows={shifts} rowKey={(s, i) => `${s.id}|${s.originalShiftStart}|${i}`} groupOf={dayOf} />;
}
