import { useState } from 'react';
import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import { useCan } from '../../auth/SessionContext.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Checkbox, FileInput, Textarea } from '../../components/ui/Field.jsx';
import { useLoading } from '../../components/ui/Loading.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { importShiftsFor } from '../../lib/merge.js';
import { parseShifts } from '../../lib/parsers.js';
import { applyProfiles } from '../../lib/shiftProfile.js';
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
      setText(await loading.run('Loading file…', () => file.text()));
      status.ok(`Loaded ${file.name}. Click "Import shifts" to save.`);
    } catch (e) {
      status.error('Could not read the file: ' + e.message);
    }
    input.value = '';
  };

  const [twoWeeks, setTwoWeeks] = useState(false); // dùng khi tuần thứ hai không có ca nào nên không tự nhận ra được

  const run = async () => {
    try {
      const parsed = await loading.run('Processing shifts…', () => parseShifts(text));
      const { list, saved, replaced, fortnightly } = importShiftsFor(data, employee, parsed, { twoWeeks });
      // không có ca hợp lệ thì không xóa gì, tránh dán nhầm làm mất lịch
      if (!saved) return status.error(`No valid shifts for ${employee.userName}. The current roster is unchanged.`);
      if (replaced && !remove) return status.error(`${employee.userName} already has shifts. Bulk import deletes the old ones, so only admin can do it.`);
      if (replaced && !await confirmDialog({ title: 'Replace shifts?', message: `Replace ${replaced} existing shift(s) of ${employee.userName} with ${saved} new one(s)?`, confirmLabel: 'Replace' })) return;
      const employees = data.employees.map((x) => (x === employee ? { ...x, approved: undefined, scheduleReviewed: undefined } /* lịch đổi: duyệt lại mục schedule */ : x));
      const current = employees[data.employees.indexOf(employee)];
      const typed = applyProfiles(employees, parsed.profiles, current);
      if (commit({ shifts: list, employees: typed.list })) {
        status.ok(`Replaced the roster of ${employee.userName}: ${saved} shift(s)${fortnightly ? ` · ${fortnightly} marked fortnightly` : ''}${typed.changed ? ' · client / service types updated' : ''}.`);
        setText('');
      }
    } catch (e) {
      status.error(e.message);
    }
  };

  return (
    <Card title="Bulk import shifts">
      <p className="mb-2.5 text-[13px] text-muted"><strong>Replaces all existing shifts</strong> of this staff member</p>
      <Checkbox label="Fortnight data (shifts in only one week repeat fortnightly)" checked={twoWeeks} onChange={setTwoWeeks} />
      <Textarea aria-label="Shift data (JSON or CSV)" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex flex-wrap items-center gap-3">
        <FileInput onChange={upload} />
        <Button variant="primary" onClick={run}>Import shifts</Button>
      </div>
      <Message message={status.message} />
      {loading.overlay}
    </Card>
  );
}
