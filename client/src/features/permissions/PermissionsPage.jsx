import { useEffect, useState } from 'react';
import { api } from '../../auth/api.js';
import Button from '../../components/ui/Button.jsx';
import Card, { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Checkbox } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { FEATURES } from '../../lib/features.js';

export default function PermissionsPage({ active }) {
  const [staff, setStaff] = useState(null);
  const status = useMessage();

  useEffect(() => {
    if (!active) return;
    status.clear();
    api('/permissions').then((r) => setStaff(r.staff)).catch((e) => status.error(e.message));
  }, [active]);

  if (!staff) return <><Empty>Đang tải quyền…</Empty><Message message={status.message} /></>;

  const set = (id, value) => { setStaff({ ...staff, [id]: value }); status.clear(); };
  const save = async () => {
    try {
      setStaff((await api('/permissions', { method: 'PUT', body: { staff } })).staff);
      status.ok('Đã lưu. Staff nhận quyền mới khi tải lại trang.');
    } catch (e) {
      status.error(e.message);
    }
  };

  const columns = [
    { header: 'Tính năng', cell: (f) => <strong>{f.label}</strong> },
    { header: 'admin', cell: () => <span className="text-muted">Toàn quyền (cố định)</span> },
    {
      header: 'staff: Xem',
      cell: (f) => <Checkbox label="Xem" checked={staff[f.id].view} onChange={(view) => set(f.id, { view, edit: view && staff[f.id].edit })} />,
    },
    {
      header: 'staff: Toàn quyền',
      cell: (f) => (f.editable
        ? <Checkbox label="Thêm / sửa / xóa" checked={staff[f.id].edit} onChange={(edit) => set(f.id, { view: edit || staff[f.id].view, edit })} />
        : <span className="text-muted">Chỉ có xem</span>),
    },
  ];

  return (
    <>
      <Card title="Phân quyền">
        <p className="text-[13px] text-muted">Bỏ chọn cả hai thì tài khoản không thấy tính năng đó.</p>
      </Card>
      <DataTable columns={columns} rows={FEATURES} rowKey={(f) => f.id} />
      <Button variant="primary" onClick={save}>Lưu quyền</Button>
      <Message message={status.message} />
    </>
  );
}
