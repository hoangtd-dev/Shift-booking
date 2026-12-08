import { NameCell } from '../../components/ui/Avatar.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { fmtDate, todayDate } from '../../lib/format.js';
import { normName } from '../../lib/names.js';
import { useData } from '../../state/DataContext.jsx';

const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

function Status({ holiday: { startDate, endDate } }) {
  const today = todayDate();
  if (startDate > today) return <Badge tone="brand">Sắp tới · còn {daysBetween(today, startDate)} ngày nữa</Badge>;
  return endDate >= today
    ? <Badge tone="bad">Đang nghỉ · còn {daysBetween(today, endDate) + 1} ngày</Badge>
    : <Badge>Đã qua</Badge>;
}

export default function LeaveTable({ term, canEdit, canRemove, onEdit, onDeleted }) {
  const { data, commit } = useData();
  const list = data.holidays
    .filter((x) => normName(x.name).includes(normName(term)))
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name, 'vi'));
  if (!list.length) return <Empty>{data.holidays.length ? 'Không có kỳ nghỉ nào khớp.' : 'Chưa có dữ liệu nghỉ phép.'}</Empty>;

  const remove = (holiday) => {
    if (confirm(`Xóa kỳ nghỉ của ${holiday.name}?`) && commit({ holidays: data.holidays.filter((y) => y !== holiday) })) onDeleted();
  };
  const columns = [
    { header: 'Nhân viên', cell: (x) => <NameCell name={x.name} /> },
    { header: 'Từ ngày', cell: (x) => fmtDate(x.startDate) },
    { header: 'Đến ngày', cell: (x) => fmtDate(x.endDate) },
    { header: 'Số ngày', cell: (x) => daysBetween(x.startDate, x.endDate) + 1 },
    { header: 'Trạng thái', cell: (x) => <Status holiday={x} /> },
    {
      header: 'Thao tác',
      cell: (x) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" onClick={() => onEdit(x)}>Sửa</Button>
          {canRemove && <Button size="sm" variant="danger" onClick={() => remove(x)}>Xóa</Button>}
        </div>
      ),
    },
  ];
  return <DataTable columns={canEdit ? columns : columns.slice(0, -1)} rows={list} rowKey={(x, i) => `${x.name}|${x.startDate}|${i}`} />;
}
