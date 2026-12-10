import { useCan } from '../../auth/SessionContext.jsx';
import { mergeYear } from '../../lib/backup.js';
import { fileToBackupText } from '../../lib/archive.js';
import { useData } from '../../state/DataContext.jsx';
import { ADMIN_KEYS, parseBackup } from '../../state/storage.js';

/* Nhập bản sao lưu (.zip hoặc .json cũ) từ một File. Vai trò staff không được nhận dữ liệu Dashboard.
   Trả về chuỗi kết quả, hoặc null nếu người dùng hủy; lỗi thì ném ra. */
export function useImport() {
  const { data, commit } = useData();
  const admin = useCan('dashboard').view;
  const allowed = (source) => (admin ? source : Object.fromEntries(Object.entries(source).filter(([k]) => !ADMIN_KEYS.includes(k))));

  return async (file, label = 'Current data') => {
    const clean = allowed(parseBackup(await fileToBackupText(file)));
    const question = clean.year
      ? `This is the ${clean.year} backup. It replaces staff, shifts, documents and the ${clean.year} records; other years of leave and email data are kept. Continue?`
      : `${label} will be REPLACED with the backup. Continue?`;
    if (!confirm(question)) return null;
    if (!commit(clean.year ? mergeYear(data, clean) : clean)) {
      commit(data); // ghi dở thì trả lại dữ liệu cũ
      throw new Error('could not save the data.');
    }
    return `Restored ${clean.employees.length} staff, ${clean.shifts.length} shifts, ${clean.holidays.length} leave records, ${clean.documents?.length ?? 0} documents.`;
  };
}
