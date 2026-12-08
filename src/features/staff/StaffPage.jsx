import { useState } from 'react';
import { useCan } from '../../auth/SessionContext.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import Modal from '../../components/ui/Modal.jsx';
import AddStaffForm from './AddStaffForm.jsx';
import StaffFilters, { NO_FILTER } from './StaffFilters.jsx';
import StaffTable from './StaffTable.jsx';

export default function StaffPage() {
  const status = useMessage(); // thông báo trên trang
  const formStatus = useMessage(); // lỗi trong popup
  const { addStaff } = useCan('staff');
  const [adding, setAdding] = useState(false);
  const [filters, setFilters] = useState(NO_FILTER);
  return (
    <>
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <StaffFilters filters={filters} onChange={setFilters} />
          {addStaff && <Button variant="primary" className="ml-auto" onClick={() => { formStatus.clear(); setAdding(true); }}>＋ Thêm nhân viên</Button>}
        </div>
        <Message message={status.message} />
      </Card>
      {adding && (
        <Modal title="Thêm nhân viên" onClose={() => setAdding(false)}>
          <AddStaffForm status={{ ...formStatus, ok: status.ok }} onDone={() => setAdding(false)} />
        </Modal>
      )}
      <StaffTable status={status} filters={filters} />
    </>
  );
}
