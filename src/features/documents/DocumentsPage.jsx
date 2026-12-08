import Modal from '../../components/ui/Modal.jsx';
import { useState } from 'react';
import { useCan } from '../../auth/SessionContext.jsx';
import Button from '../../components/ui/Button.jsx';
import Card, { Empty } from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Field.jsx';
import { normName } from '../../lib/names.js';
import { useData } from '../../state/DataContext.jsx';
import DocumentForm from './DocumentForm.jsx';
import DocumentTree from './DocumentTree.jsx';
import DocumentView from './DocumentView.jsx';

export default function DocumentsPage() {
  const { data, commit } = useData();
  const { edit } = useCan('documents');
  const [openId, setOpenId] = useState('');
  const [editing, setEditing] = useState(null); // null = không sửa, {} = tạo mới
  const [term, setTerm] = useState('');

  const open = data.documents.find((d) => d.id === openId);
  const shown = data.documents.filter((d) => normName(`${d.title} ${d.category} ${d.subcategory}`).includes(normName(term)));

  const save = (doc) => {
    const others = data.documents.filter((d) => d.id !== doc.id);
    if (commit({ documents: [...others, doc] })) {
      setOpenId(doc.id);
      setEditing(null);
    }
  };
  const remove = (doc) => {
    if (confirm(`Delete document "${doc.title}"?`)) commit({ documents: data.documents.filter((d) => d.id !== doc.id) });
  };

  let main = <Empty>{data.documents.length ? 'Select a document to view.' : 'No documents yet.'}</Empty>;
  const form = editing && edit && <DocumentForm key={editing.id || 'new'} doc={editing} onSave={save} onCancel={() => setEditing(null)} />;
  if (form && editing.id) main = <Card title="Edit document">{form}</Card>;
  else if (open) main = <DocumentView doc={open} onEdit={edit ? () => setEditing(open) : null} onDelete={() => remove(open)} />;

  return (
    <div className="grid grid-cols-[280px_minmax(0,1fr)] items-start gap-5 max-[800px]:grid-cols-1 max-[800px]:gap-0">
      <Card className="p-3!">
        {edit && <Button variant="primary" className="mb-2.5 w-full" onClick={() => setEditing({})}>＋ New document</Button>}
        <Input type="search" aria-label="Search documents" className="mb-2.5 w-full" value={term} onChange={(e) => setTerm(e.target.value)} />
        <DocumentTree documents={shown} selected={openId} onSelect={(id) => { setOpenId(id); setEditing(null); }} />
      </Card>
      {main}
      {form && !editing.id && <Modal title="New document" onClose={() => setEditing(null)}>{form}</Modal>}
    </div>
  );
}
