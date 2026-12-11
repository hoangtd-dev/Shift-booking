import { str } from './text.js';

export const NO_CATEGORY = 'Uncategorised';

// Chỉ còn một loại tài liệu: Q&A
const DOC_TYPE = 'qa';

// title = câu hỏi, content = câu trả lời. Mọi tài liệu đều là Q&A (loại khác đã bỏ); sub-category cũ không còn dùng.
export const parseDocuments = (list) => list.filter((d) => d && str(d.id) && str(d.title)).map((d) => ({
  id: str(d.id),
  type: DOC_TYPE,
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
