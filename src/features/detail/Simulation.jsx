import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { FileInput, Textarea } from '../../components/ui/Field.jsx';
import { useLoading } from '../../components/ui/Loading.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { mondayOf } from '../../lib/dates.js';
import { shiftOwnedBy } from '../../lib/employees.js';
import { buildMatcher } from '../../lib/names.js';
import { parseShifts } from '../../lib/parsers.js';
import { sortShifts } from '../../lib/shifts.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';

export default function Simulation({ employee, active, onChange }) {
  const { data } = useData();
  const { pickWeek } = useUi();
  const [text, setText] = useState('');
  const status = useMessage();
  const loading = useLoading();

  const run = (input) => {
    try {
      const mine = parseShifts(input).records.filter(shiftOwnedBy(data.employees, employee));
      if (!mine.length) return status.error(`Không có ca hợp lệ nào của ${employee.userName}.`);
      const match = buildMatcher(data.employees);
      const shifts = sortShifts(mine).map((s) => ({
        ...s, eventResources: s.eventResources.filter((r) => match(r.userFullName).includes(employee)),
      }));
      const mondays = [...new Set(shifts.map((s) => mondayOf(s.originalShiftStart.slice(0, 10))))].sort();
      onChange({ shifts, repeat: mondays.length === 1 });
      pickWeek(mondays[0]);
      status.ok(`Đang mô phỏng ${shifts.length} ca (chưa lưu).`);
    } catch (e) {
      status.error(e.message);
    }
  };

  const upload = async (ev) => {
    const input = ev.target;
    const file = input.files[0];
    if (!file) return;
    try {
      const content = await loading.run('Đang tải file…', () => file.text());
      setText(content);
      run(content);
    } catch (e) {
      status.error('Không đọc được file: ' + e.message);
    }
    input.value = '';
  };

  return (
    <Card title="Mô phỏng lịch (không lưu)">
      <p className="mb-2.5 text-[13px] text-muted">Dán dữ liệu ca làm để xem trước giờ làm và checklist SCHADS. Lịch giả định thay toàn bộ ca hiện có của người này.</p>
      <Textarea aria-label="Dữ liệu ca làm để mô phỏng" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex flex-wrap items-center gap-3">
        <FileInput onChange={upload} />
        <Button variant="primary" onClick={() => run(text)}>Mô phỏng</Button>
        {active && <Button onClick={() => { onChange(null); status.clear(); }}>Thoát mô phỏng</Button>}
      </div>
      <Message message={status.message} />
      {loading.overlay}
    </Card>
  );
}
