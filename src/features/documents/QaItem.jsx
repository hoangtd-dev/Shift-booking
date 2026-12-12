import Button from '../../components/ui/Button.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import { cn } from '../../lib/cn.js';
import { updatedWhenOf } from '../../lib/format.js';

// Một câu hỏi: bấm để mở câu trả lời; Edit / Delete nằm trong phần đã mở
export default function QaItem({ doc, open, onToggle, onEdit, onDelete }) {
  return (
    <article>
      <button type="button" aria-expanded={open} onClick={onToggle}
        className="flex w-full items-start gap-3 py-3 text-left hover:text-ink">
        <span aria-hidden="true" className={cn('mt-0.5 text-muted transition-transform', open && 'rotate-90')}>▸</span>
        <span className="flex-1 text-[15px] font-semibold">{doc.title}</span>
      </button>
      {open && (
        <div className="pb-4 pl-6">
          <div className="max-w-3xl whitespace-pre-wrap leading-relaxed text-ink/80 [overflow-wrap:anywhere]">
            {doc.content || <span className="text-muted">No answer yet.</span>}
          </div>
          {doc.updatedBy && <p className="mt-2 text-xs text-muted">Updated by {doc.updatedBy} · {updatedWhenOf(doc)}</p>}
          {onEdit && (
            <div className="mt-2 flex gap-1">
              <Button size="sm" variant="ghost" onClick={onEdit}>Edit</Button>
              {onDelete && <IconButton icon="delete" label="Delete" variant="ghost" className="hover:text-bad!" onClick={onDelete} />}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
