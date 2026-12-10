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
      if (!mine.length) return status.error(`No valid shifts for ${employee.userName}.`);
      const match = buildMatcher(data.employees);
      const shifts = sortShifts(mine).map((s) => ({
        ...s, eventResources: s.eventResources.filter((r) => match(r.userFullName).includes(employee)),
      }));
      const mondays = [...new Set(shifts.map((s) => mondayOf(s.originalShiftStart.slice(0, 10))))].sort();
      onChange({ shifts, repeat: mondays.length === 1 });
      pickWeek(mondays[0]);
      status.ok(`Simulating ${shifts.length} shift(s) (not saved).`);
    } catch (e) {
      status.error(e.message);
    }
  };

  const upload = async (ev) => {
    const input = ev.target;
    const file = input.files[0];
    if (!file) return;
    try {
      const content = await loading.run('Loading file…', () => file.text());
      setText(content);
      run(content);
    } catch (e) {
      status.error('Could not read the file: ' + e.message);
    }
    input.value = '';
  };

  return (
    <Card title="Roster simulation (not saved)">
      <p className="mb-2.5 text-[13px] text-muted">Paste shift data to preview hours and the SCHADS checklist. The simulated roster replaces all of this person's current shifts.</p>
      <Textarea aria-label="Shift data to simulate" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex flex-wrap items-center gap-3">
        <FileInput onChange={upload} />
        <Button variant="primary" onClick={() => run(text)}>Simulate</Button>
        {active && <Button onClick={() => { onChange(null); status.clear(); }}>Exit simulation</Button>}
      </div>
      <Message message={status.message} />
      {loading.overlay}
    </Card>
  );
}
