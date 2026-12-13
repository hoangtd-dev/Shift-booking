import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { FileInput, Select, Textarea } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { mergeEmployees, mergeHolidays, mergeShifts } from '../../lib/merge.js';
import { parseEmployees, parseHolidays, parseShifts } from '../../lib/parsers.js';
import { applyProfiles } from '../../lib/shiftProfile.js';
import { useData } from '../../state/DataContext.jsx';

const KINDS = {
  employees: { label: 'Staff', parse: parseEmployees, merge: mergeEmployees, key: 'employees', hint: 'JSON or CSV with userName / firstName / lastName' },
  shifts: { label: 'Shifts', parse: parseShifts, merge: mergeShifts, key: 'shifts', hint: 'JSON or CSV exported from the roster system' },
  holidays: { label: 'Leave', parse: parseHolidays, merge: mergeHolidays, key: 'holidays', hint: 'One per line: name, start date, end date' },
};

// Chỉ super admin: dán dữ liệu thô rồi gộp vào dữ liệu hiện có (không xóa gì)
export default function PasteImport() {
  const { data, commit } = useData();
  const status = useMessage();
  const [kind, setKind] = useState('employees');
  const [text, setText] = useState('');
  const spec = KINDS[kind];

  const load = async (ev) => {
    const input = ev.target;
    if (input.files[0]) setText(await input.files[0].text());
    input.value = '';
  };

  const run = () => {
    try {
      const parsed = spec.parse(text);
      if (!parsed.records.length) return status.error(`No valid ${spec.label.toLowerCase()} found.${parsed.errors[0] ? ' ' + parsed.errors[0] : ''}`);
      const { list, added, updated } = spec.merge(data[spec.key], parsed.records);
      // dán ca thì cập nhật luôn Client type / Service type của nhân viên có tên trong đó
      const typed = kind === 'shifts' ? applyProfiles(data.employees, parsed.profiles) : null;
      if (!commit({ [spec.key]: list, ...(typed?.changed && { employees: typed.list }) })) return;
      const notes = [typed?.changed && `client / service types updated for ${typed.changed} staff`, parsed.errors.length && `${parsed.errors.length} line(s) skipped`, parsed.skippedIds?.length && `${parsed.skippedIds.length} shift(s) ignored (not recurring or wrong status)`].filter(Boolean);
      status.ok(`${spec.label}: ${added} added, ${updated} updated${notes.length ? ' · ' + notes.join(' · ') : ''}.`);
      setText('');
    } catch (e) {
      status.error(e.message);
    }
  };

  return (
    <Card title="Paste import (super admin)">
      <p className="mb-3 text-[13px] text-muted">Paste raw data to merge it into the current data. Nothing is deleted; matching records are updated.</p>
      <div className="mb-2.5 flex flex-wrap items-center gap-3">
        <Select aria-label="Data type" value={kind} onChange={(e) => setKind(e.target.value)} options={Object.entries(KINDS).map(([id, k]) => [id, k.label])} />
        <span className="text-[13px] text-muted">{spec.hint}</span>
      </div>
      <Textarea aria-label={`${spec.label} data`} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex flex-wrap items-center gap-3">
        <FileInput onChange={load} />
        <Button variant="primary" disabled={!text.trim()} onClick={run}>Import {spec.label.toLowerCase()}</Button>
      </div>
      <Message message={status.message} />
    </Card>
  );
}
