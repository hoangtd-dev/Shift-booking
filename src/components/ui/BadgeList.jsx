import Badge from './Badge.jsx';

/* Danh sách nhãn gọn cho bảng: chỉ hiện giá trị đầu tiên và "+N" cho phần còn lại; rê chuột vào để xem hết. */
export default function BadgeList({ items, tone = 'neutral' }) {
  if (!items?.length) return '—';
  const [first, ...rest] = items;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap" title={rest.length ? items.join(', ') : undefined}>
      <Badge tone={tone}>{first}</Badge>
      {rest.length > 0 && <Badge tone="neutral" className="cursor-default" aria-label={`and ${rest.length} more: ${rest.join(', ')}`}>+{rest.length}</Badge>}
    </span>
  );
}
