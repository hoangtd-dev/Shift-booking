import Modal from '../../components/ui/Modal.jsx';
import { useCan } from '../../auth/SessionContext.jsx';
import { useEffect, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Field, Input } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { todayDate } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';
import LeaveForm from './LeaveForm.jsx';
import LeaveTable from './LeaveTable.jsx';

export default function LeavePage({ active }) {
  const { data, commit } = useData();
  const status = useMessage();
  const { edit: canEdit, remove } = useCan('leave');
  const [adding, setAdding] = useState(false);
  const [term, setTerm] = useState('');

  // Mở tab: xóa hẳn các kỳ nghỉ có ngày kết thúc đã qua (kết thúc hôm nay vẫn giữ)
  useEffect(() => {
    if (!active || !remove) return; // không có quyền xóa thì không tự xóa
    status.clear();
    const current = data.holidays.filter((x) => x.endDate >= todayDate());
    const removed = data.holidays.length - current.length;
    if (removed && commit({ holidays: current })) {
      status.ok(`Đã tự xóa ${removed} kỳ nghỉ đã qua.`);
    }
  }, [active]);

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Tìm theo tên" className="max-w-xs"><Input type="search" value={term} onChange={(e) => setTerm(e.target.value)} /></Field>
          {canEdit && <Button variant="primary" className="ml-auto" onClick={() => { status.clear(); setAdding(true); }}>＋ Thêm kỳ nghỉ</Button>}
        </div>
        <Message message={status.message} />
      </Card>
      {adding && (
        <Modal title="Thêm kỳ nghỉ" onClose={() => setAdding(false)}>
          <LeaveForm onSaved={() => { setAdding(false); status.ok('Đã thêm kỳ nghỉ.'); }} />
        </Modal>
      )}
      <LeaveTable term={term} canEdit={canEdit} canRemove={remove} status={status} />
    </>
  );
}
