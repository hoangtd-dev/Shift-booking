import Modal from '../../components/ui/Modal.jsx';
import { useState } from 'react';
import { useCan } from '../../auth/SessionContext.jsx';
import Button from '../../components/ui/Button.jsx';
import Card, { Empty } from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Field.jsx';
import { groupDocuments } from '../../lib/documents.js';
import { normName } from '../../lib/names.js';
import { useData } from '../../state/DataContext.jsx';
import DocumentForm from './DocumentForm.jsx';
import DocumentTree from './DocumentTree.jsx';
import DocumentView from './DocumentView.jsx';

export default function DocumentsPage() {
  const { data, commit } = useData();
  const { edit, remove: canRemove } = useCan('documents');
  const [openId, setOpenId] = useState('');
  const [editing, setEditing] = useState(null); // null = không sửa, {} = tạo mới
  const [term, setTerm] = useState('');

  const shown = data.documents.filter((d) => normName(`${d.title} ${d.category} ${d.subcategory} ${d.content}`).includes(normName(term)));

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

  const form = editing && edit && <DocumentForm key={editing.id || 'new'} doc={editing} onSave={save} onCancel={() => setEditing(null)} />;
  const select = (id) => {
    setOpenId(id);
    setEditing(null);
    document.getElementById(`view-${id}`)?.scrollIntoView({ behavior: 'smooth' });
  };
  const entry = (doc) => (form && editing.id === doc.id
    ? <div key={doc.id} className="py-3">{form}</div>
    : <DocumentView key={doc.id} doc={doc} onEdit={edit ? () => setEditing(doc) : null} onDelete={canRemove ? () => remove(doc) : null} />);

  return (
    <div className="grid grid-cols-[280px_minmax(0,1fr)] items-start gap-5 max-[800px]:grid-cols-1 max-[800px]:gap-0">
      <Card className="p-3! sticky top-4 max-[800px]:static">
        {edit && <Button variant="primary" className="mb-2.5 w-full" onClick={() => setEditing({})}>＋ New document</Button>}
        <Input type="search" aria-label="Search documents" className="mb-2.5 w-full" value={term} onChange={(e) => setTerm(e.target.value)} />
        <DocumentTree documents={shown} selected={openId} onSelect={select} />
      </Card>
      <div>
        {!shown.length && <Empty>{data.documents.length ? 'No matching documents.' : 'No documents yet.'}</Empty>}
        {shown.length > 0 && (
          <Card className="px-7 py-6 max-[800px]:px-4">
            {groupDocuments(shown).map(([category, subs]) => (
              <section key={category} className="mb-9 last:mb-0">
                <h2 className="mb-4 border-b-2 border-ink pb-1.5 text-xl">{category}</h2>
                {subs.map(([sub, docs]) => (
                  <div key={sub} className="mb-6 last:mb-0">
                    {sub && <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">{sub}</h3>}
                    <div className="divide-y divide-line">{docs.map(entry)}</div>
                  </div>
                ))}
              </section>
            ))}
          </Card>
        )}
      </div>
      {form && !editing.id && <Modal title="New document" onClose={() => setEditing(null)}>{form}</Modal>}
    </div>
  );
}
