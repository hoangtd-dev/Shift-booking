import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { NO_CATEGORY } from '../../lib/documents.js';
import { fmtDate } from '../../lib/format.js';

export default function DocumentView({ doc, onEdit, onDelete }) {
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2>{doc.title}</h2>
          <p className="text-[13px] text-muted">
            {doc.category || NO_CATEGORY}{doc.subcategory && ` › ${doc.subcategory}`}
            {doc.updatedAt && ` · updated ${fmtDate(doc.updatedAt)}`}
          </p>
        </div>
        {onEdit && (
          <div className="flex gap-2">
            <Button size="sm" onClick={onEdit}>Edit</Button>
            <Button size="sm" variant="danger" onClick={onDelete}>Delete</Button>
          </div>
        )}
      </div>
      <div className="whitespace-pre-wrap [overflow-wrap:anywhere]">{doc.content}</div>
    </Card>
  );
}
