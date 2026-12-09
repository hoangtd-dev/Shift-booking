import Button from '../../components/ui/Button.jsx';

// Một mục trong trang đọc liền: tiêu đề + nội dung, nút sửa/xóa nhỏ bên phải
export default function DocumentView({ doc, onEdit, onDelete }) {
  return (
    <article id={`view-${doc.id}`} className="scroll-mt-24 py-2.5">
      <div className="flex items-start justify-between gap-3">
        <h4 className="border-l-[3px] border-brand pl-2.5 text-[15px] font-semibold text-brand-text">{doc.title}</h4>
        {onEdit && (
          <div className="flex shrink-0 gap-1.5">
            <Button size="sm" onClick={onEdit}>Edit</Button>
            {onDelete && <Button size="sm" variant="danger" onClick={onDelete}>Delete</Button>}
          </div>
        )}
      </div>
      {doc.content && <div className="mt-1 pl-[13px] whitespace-pre-wrap [overflow-wrap:anywhere]">{doc.content}</div>}
    </article>
  );
}
