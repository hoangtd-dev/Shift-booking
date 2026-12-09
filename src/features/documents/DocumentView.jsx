import Button from '../../components/ui/Button.jsx';

// Một mục trong trang đọc liền: tiêu đề đậm, nội dung bên dưới, nút sửa/xóa mờ ở bên phải
export default function DocumentView({ doc, onEdit, onDelete }) {
  return (
    <article id={`view-${doc.id}`} className="scroll-mt-24 py-4">
      <div className="flex items-start justify-between gap-3">
        <h4 className="text-base font-semibold">{doc.title}</h4>
        {onEdit && (
          <div className="flex shrink-0 gap-1">
            <Button size="sm" variant="ghost" onClick={onEdit}>Edit</Button>
            {onDelete && <Button size="sm" variant="ghost" className="hover:text-bad!" onClick={onDelete}>Delete</Button>}
          </div>
        )}
      </div>
      {doc.content && <div className="mt-1.5 max-w-3xl whitespace-pre-wrap leading-relaxed text-ink/80 [overflow-wrap:anywhere]">{doc.content}</div>}
    </article>
  );
}
