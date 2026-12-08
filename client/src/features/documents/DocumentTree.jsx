import { cn } from '../../lib/cn.js';
import { groupDocuments } from '../../lib/documents.js';

export default function DocumentTree({ documents, selected, onSelect }) {
  const item = (doc) => (
    <button key={doc.id} type="button" onClick={() => onSelect(doc.id)}
      className={cn('block w-full rounded-lg px-2.5 py-1.5 text-left', selected === doc.id ? 'bg-brand/15 text-brand-text' : 'hover:bg-surface-2')}>
      {doc.title}
    </button>
  );
  return groupDocuments(documents).map(([category, subs]) => (
    <details key={category} open>
      <summary className="py-1 font-semibold">{category}</summary>
      <div className="pl-3">
        {subs.map(([sub, docs]) => (sub ? (
          <details key={sub} open>
            <summary className="py-1 text-muted">{sub}</summary>
            <div className="pl-3">{docs.map(item)}</div>
          </details>
        ) : <div key="">{docs.map(item)}</div>))}
      </div>
    </details>
  ));
}
