import { str } from './text.js';

export const NO_CATEGORY = 'Uncategorised';

/* Loại tài liệu. Hiện chỉ Q&A dùng được; các loại khác đã có chỗ trong giao diện, chưa làm. */
export const DOC_TYPES = [
  { id: 'qa', label: 'Q&A', ready: true },
  { id: 'guides', label: 'Guides', ready: false, note: 'Step-by-step instructions, one page per task.' },
  { id: 'policies', label: 'Policies', ready: false, note: 'Official rules and procedures, with a version and an owner.' },
  { id: 'templates', label: 'Templates', ready: false, note: 'Copy-ready messages and forms.' },
];

// title = câu hỏi, content = câu trả lời. Bản cũ không có type thì là Q&A; sub-category cũ không còn dùng.
export const parseDocuments = (list) => list.filter((d) => d && str(d.id) && str(d.title)).map((d) => ({
  id: str(d.id),
  type: DOC_TYPES.some((t) => t.id === d.type) ? d.type : 'qa',
  title: str(d.title),
  category: str(d.category),
  content: String(d.content ?? ''),
  updatedAt: str(d.updatedAt),
  updatedBy: str(d.updatedBy),
}));

// [[danh mục, [tài liệu]]], sắp theo tên
export function groupDocuments(list) {
  const groups = new Map();
  for (const doc of [...list].sort((a, b) => a.title.localeCompare(b.title, 'vi'))) {
    const category = doc.category || NO_CATEGORY;
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(doc);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b, 'vi'));
}
