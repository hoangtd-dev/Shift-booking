import { useCan } from '../../auth/SessionContext.jsx';
import { useEffect, useRef, useState } from 'react';
import Card from '../../components/ui/Card.jsx';
import { Field, Input } from '../../components/ui/Field.jsx';
import { useMessage } from '../../components/ui/Message.jsx';
import { todayDate } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';
import LeaveForm from './LeaveForm.jsx';
import LeaveTable from './LeaveTable.jsx';

export default function LeavePage({ active }) {
  const { data, commit } = useData();
  const status = useMessage();
  const { edit: canEdit, remove } = useCan('leave');
  const [editing, setEditing] = useState(null); // kỳ nghỉ đang sửa
  const [term, setTerm] = useState('');
  const formRef = useRef(null);

  // Mở tab: xóa hẳn các kỳ nghỉ có ngày kết thúc đã qua (kết thúc hôm nay vẫn giữ)
  useEffect(() => {
    if (!active || !remove) return; // không có quyền xóa thì không tự xóa
    status.clear();
    const current = data.holidays.filter((x) => x.endDate >= todayDate());
    const removed = data.holidays.length - current.length;
    if (removed && commit({ holidays: current })) {
      setEditing(null);
      status.ok(`Đã tự xóa ${removed} kỳ nghỉ đã qua.`);
    }
  }, [active]);

  const edit = (holiday) => {
    setEditing(holiday);
    formRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <>
      {canEdit && <div ref={formRef}>
        <LeaveForm key={editing ? `${editing.name}|${editing.startDate}|${editing.endDate}` : 'new'}
          editing={editing} onDone={() => setEditing(null)} status={status} />
      </div>}
      <Card>
        <Field label="Tìm theo tên" className="max-w-xs"><Input type="search" value={term} onChange={(e) => setTerm(e.target.value)} /></Field>
      </Card>
      <LeaveTable term={term} canEdit={canEdit} canRemove={remove} onEdit={edit} onDeleted={() => { setEditing(null); status.ok('Đã xóa kỳ nghỉ.'); }} />
    </>
  );
}
