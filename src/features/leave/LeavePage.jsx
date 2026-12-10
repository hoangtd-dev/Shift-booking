import Modal from '../../components/ui/Modal.jsx';
import { useCan } from '../../auth/SessionContext.jsx';
import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Field, Input } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import LeaveForm from './LeaveForm.jsx';
import LeaveTable from './LeaveTable.jsx';

export default function LeavePage() {
  const status = useMessage();
  const { edit: canEdit, remove } = useCan('leave');
  const [adding, setAdding] = useState(false);
  const [term, setTerm] = useState('');

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Search by name" className="max-w-xs"><Input type="search" value={term} onChange={(e) => setTerm(e.target.value)} /></Field>
          {canEdit && <Button variant="primary" className="ml-auto" onClick={() => { status.clear(); setAdding(true); }}>＋ Add leave</Button>}
        </div>
        <Message message={status.message} />
      </Card>
      {adding && (
        <Modal title="Add leave" onClose={() => setAdding(false)}>
          <LeaveForm onSaved={() => { setAdding(false); status.ok('Leave added.'); }} />
        </Modal>
      )}
      <LeaveTable term={term} canEdit={canEdit} canRemove={remove} status={status} />
    </>
  );
}
