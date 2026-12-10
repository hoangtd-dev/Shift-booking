import { useState } from 'react';
import { useCan } from '../../auth/SessionContext.jsx';
import Button from '../../components/ui/Button.jsx';
import Card, { Empty } from '../../components/ui/Card.jsx';
import { Input, Select } from '../../components/ui/Field.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { cn } from '../../lib/cn.js';
import { DOC_TYPES, groupDocuments } from '../../lib/documents.js';
import { normName } from '../../lib/names.js';
import { useData } from '../../state/DataContext.jsx';
import DocumentForm from './DocumentForm.jsx';
import QaItem from './QaItem.jsx';

// Loại tài liệu chưa làm: chỉ giữ chỗ để thấy bố cục sau này
function ComingSoon({ type }) {
  return (
    <Card className="py-10 text-center">
      <h2>{type.label}</h2>
      <p className="mx-auto mt-1 max-w-md text-muted">{type.note}</p>
      <p className="mt-3 text-[13px] text-muted">Coming soon.</p>
    </Card>
  );
}

export default function DocumentsPage() {
  const { data, commit } = useData();
  const { edit, remove: canRemove } = useCan('documents');
  const [type, setType] = useState('qa');
  const [term, setTerm] = useState('');
  const [category, setCategory] = useState('');
  const [opened, setOpened] = useState(() => new Set());
  const [editing, setEditing] = useState(null); // null = không sửa, {} = tạo mới

  const qa = data.documents.filter((d) => d.type === 'qa');
  const categories = [...new Set(qa.map((d) => d.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  const shown = qa.filter((d) => (!category || d.category === category)
    && normName(`${d.title} ${d.category} ${d.content}`).includes(normName(term)));
  const searching = term.trim() !== '';

  const toggle = (id) => setOpened((old) => { const next = new Set(old); if (!next.delete(id)) next.add(id); return next; });
  const save = (doc) => {
    const others = data.documents.filter((d) => d.id !== doc.id);
    if (commit({ documents: [...others, doc] })) {
      setOpened((old) => new Set(old).add(doc.id));
      setEditing(null);
    }
  };
  const remove = (doc) => {
    if (confirm(`Delete "${doc.title}"?`)) commit({ documents: data.documents.filter((d) => d.id !== doc.id) });
  };
  const form = editing && edit && <DocumentForm key={editing.id || 'new'} doc={editing} onSave={save} onCancel={() => setEditing(null)} />;

  const current = DOC_TYPES.find((t) => t.id === type);
  return (
    <>
      <nav aria-label="Document types" className="mb-4 flex flex-wrap gap-1 border-b border-line">
        {DOC_TYPES.map((t) => (
          <button key={t.id} type="button" aria-current={type === t.id ? 'page' : undefined} onClick={() => setType(t.id)}
            className={cn('-mb-px border-b-2 px-3.5 py-2 font-medium',
              type === t.id ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink')}>
            {t.label}
            {!t.ready && <span className="ml-1.5 text-[11px] font-normal text-muted">soon</span>}
          </button>
        ))}
      </nav>

      {!current.ready ? <ComingSoon type={current} /> : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Input type="search" aria-label="Search Q&A" placeholder="Search questions and answers" className="min-w-60 flex-1" value={term} onChange={(e) => setTerm(e.target.value)} />
            <Select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}
              options={[['', 'All categories'], ...categories.map((c) => [c, c])]} />
            {edit && <Button variant="primary" onClick={() => setEditing({})}>＋ New Q&A</Button>}
          </div>
          {!shown.length && <Empty>{qa.length ? 'No matching questions.' : 'No Q&A yet.'}</Empty>}
          {groupDocuments(shown).map(([name, docs]) => (
            <section key={name} className="mb-6">
              <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">{name} · {docs.length}</h2>
              <div className="divide-y divide-line rounded-2xl border border-line bg-surface px-5 max-[800px]:px-3.5">
                {docs.map((doc) => (form && editing.id === doc.id
                  ? <div key={doc.id} className="py-4">{form}</div>
                  : <QaItem key={doc.id} doc={doc} open={searching || opened.has(doc.id)} onToggle={() => toggle(doc.id)}
                    onEdit={edit ? () => setEditing(doc) : null} onDelete={canRemove ? () => remove(doc) : null} />))}
              </div>
            </section>
          ))}
          {form && !editing.id && <Modal title="New Q&A" onClose={() => setEditing(null)}>{form}</Modal>}
        </>
      )}
    </>
  );
}
