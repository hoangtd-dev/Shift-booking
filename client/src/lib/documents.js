import { str } from './text.js';

export const NO_CATEGORY = 'Chưa phân loại';

export const parseDocuments = (list) => list.filter((d) => d && str(d.id) && str(d.title)).map((d) => ({
  id: str(d.id),
  title: str(d.title),
  category: str(d.category),
  subcategory: str(d.subcategory),
  content: String(d.content ?? ''),
  updatedAt: str(d.updatedAt),
}));

// [[danh mục, [[danh mục con, [tài liệu]]]]], sắp theo tên
export function groupDocuments(list) {
  const tree = new Map();
  for (const doc of [...list].sort((a, b) => a.title.localeCompare(b.title, 'vi'))) {
    const category = doc.category || NO_CATEGORY;
    if (!tree.has(category)) tree.set(category, new Map());
    const subs = tree.get(category);
    if (!subs.has(doc.subcategory)) subs.set(doc.subcategory, []);
    subs.get(doc.subcategory).push(doc);
  }
  const sorted = (map) => [...map].sort(([a], [b]) => a.localeCompare(b, 'vi'));
  return sorted(tree).map(([category, subs]) => [category, sorted(subs)]);
}
