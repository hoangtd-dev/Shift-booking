import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import { useCan } from '../../auth/SessionContext.jsx';
import { mergeYear } from '../../lib/backup.js';
import { DATA_LABELS, fileToBackupText } from '../../lib/archive.js';
import { useData } from '../../state/DataContext.jsx';
import { ADMIN_KEYS, parseBackup } from '../../state/storage.js';

/* Nhập bản sao lưu (.zip hoặc .json cũ) từ một File. Vai trò staff không được nhận dữ liệu Dashboard và Document.
   Trả về chuỗi kết quả, hoặc null nếu người dùng hủy; lỗi thì ném ra. */
export function useImport() {
  const { data, commit } = useData();
  const admin = useCan('dashboard').view;
  const allowed = (source) => (admin ? source : Object.fromEntries(Object.entries(source).filter(([k]) => ![...ADMIN_KEYS, 'documents'].includes(k))));

  return async (file, label = 'Current data') => {
    const clean = allowed(parseBackup(await fileToBackupText(file)));
    const parts = Object.keys(clean).filter((k) => k !== 'year').map((k) => DATA_LABELS[k]).join(', ');
    const question = clean.year
      ? `This is the ${clean.year} backup. It replaces ${parts}; other years of leave and email data are kept. Continue?`
      : `${label}: ${parts} will be REPLACED with the file. Continue?`;
    if (!await confirmDialog({ title: 'Replace data?', message: question.replace(' Continue?', ''), confirmLabel: 'Replace' })) return null;
    if (!commit(clean.year ? mergeYear(data, clean) : clean)) {
      commit(data); // ghi dở thì trả lại dữ liệu cũ
      throw new Error('could not save the data.');
    }
    return `Imported ${Object.keys(clean).filter((k) => k !== 'year').map((k) => `${clean[k].length} ${DATA_LABELS[k].toLowerCase()}`).join(', ')}.`;
  };
}
