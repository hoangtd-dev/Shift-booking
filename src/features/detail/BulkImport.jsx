import { useState } from 'react';
import { useCan } from '../../auth/SessionContext.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { FileInput, Textarea } from '../../components/ui/Field.jsx';
import { useLoading } from '../../components/ui/Loading.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { importShiftsFor } from '../../lib/merge.js';
import { parseShifts } from '../../lib/parsers.js';
import { useData } from '../../state/DataContext.jsx';

export default function BulkImport({ employee }) {
  const { data, commit } = useData();
  const [text, setText] = useState('');
  const status = useMessage();
  const loading = useLoading();
  const { remove } = useCan('staff');

  const upload = async (ev) => {
    const input = ev.target;
    const file = input.files[0];
    if (!file) return;
    try {
      setText(await loading.run('Đang tải file…', () => file.text()));
      status.ok(`Đã tải ${file.name}. Bấm "Nhập ca" để lưu.`);
    } catch (e) {
      status.error('Không đọc được file: ' + e.message);
    }
    input.value = '';
  };

  const run = async () => {
    try {
      const parsed = await loading.run('Đang xử lý ca làm…', () => parseShifts(text));
      const { list, saved, replaced } = importShiftsFor(data, employee, parsed);
      // không có ca hợp lệ thì không xóa gì, tránh dán nhầm làm mất lịch
      if (!saved) return status.error(`Không có ca hợp lệ nào của ${employee.userName}. Lịch hiện tại được giữ nguyên.`);
      if (replaced && !remove) return status.error(`${employee.userName} đã có ca. Nhập hàng loạt sẽ xóa ca cũ nên chỉ admin làm được.`);
      if (replaced && !confirm(`Thay ${replaced} ca hiện có của ${employee.userName} bằng ${saved} ca mới?`)) return;
      const employees = data.employees.map((x) => (x === employee ? { ...x, pending: true } : x));
      if (commit({ shifts: list, employees })) {
        status.ok(`Đã thay lịch của ${employee.userName}: ${saved} ca.`);
        setText('');
      }
    } catch (e) {
      status.error(e.message);
    }
  };

  return (
    <Card title="Nhập ca làm hàng loạt">
      <p className="mb-2.5 text-[13px] text-muted"><strong>Thay toàn bộ ca hiện có</strong> của nhân viên này. Chỉ lấy ca lặp lại, trạng thái Published, Cancelled, Approved hoặc Invoiced.</p>
      <Textarea aria-label="Dữ liệu ca làm (JSON hoặc CSV)" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex flex-wrap items-center gap-3">
        <FileInput onChange={upload} />
        <Button variant="primary" onClick={run}>Nhập ca</Button>
      </div>
      <Message message={status.message} />
      {loading.overlay}
    </Card>
  );
}
