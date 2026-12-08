import { useCan } from '../../auth/SessionContext.jsx';
import Button, { buttonClass } from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useLoading } from '../../components/ui/Loading.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { todayDate } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';
import { downloadBackup, parseBackup } from '../../state/storage.js';

export default function DataPage() {
  const { data, commit, setLoadErrors } = useData();
  const status = useMessage();
  const { remove } = useCan('data');
  // Khôi phục sẽ thay hết dữ liệu: người không có quyền xóa chỉ được nhập khi chưa có gì
  const canRestore = remove || Object.values(data).every((list) => !list.length);
  const loading = useLoading();

  const restore = async (ev) => {
    const input = ev.target;
    const file = input.files[0];
    if (!file) return;
    try {
      const clean = await loading.run('Đang tải dữ liệu…', async () => parseBackup(await file.text()));
      if (!confirm('Dữ liệu hiện tại sẽ được THAY THẾ bằng dữ liệu trong backup. Tiếp tục?')) return;
      if (commit(clean)) {
        status.ok(`Đã khôi phục ${clean.employees.length} nhân viên, ${clean.shifts.length} ca làm, ${clean.holidays.length} kỳ nghỉ, ${clean.documents?.length ?? 0} tài liệu.`);
      } else {
        commit(data); // ghi dở thì trả lại dữ liệu cũ
      }
    } catch (e) {
      status.error('Không khôi phục được: ' + e.message);
    } finally {
      input.value = '';
    }
  };

  const clearAll = () => {
    if (!confirm('Xóa toàn bộ nhân viên, ca làm, nghỉ phép và tài liệu? Không thể hoàn tác.')) return;
    if (!commit({ employees: [], shifts: [], holidays: [], documents: [] })) return;
    setLoadErrors([]);
    status.ok('Đã xóa toàn bộ dữ liệu.');
  };

  return (
    <Card title="Dữ liệu">
      <p className="mb-3 text-[13px] text-muted">Xuất file để chuyển sang máy khác. Chỉ nhập được file do ứng dụng này xuất ra.</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={() => downloadBackup(data, todayDate())}>Xuất dữ liệu</Button>
        {canRestore && <label className={`${buttonClass()} cursor-pointer`}>
          Nhập từ file đã xuất <input type="file" accept=".json" className="sr-only" onChange={restore} />
        </label>}
        {remove && <Button variant="danger" onClick={clearAll}>Xóa toàn bộ dữ liệu</Button>}
      </div>
      <Message message={status.message} />
      {loading.overlay}
    </Card>
  );
}
