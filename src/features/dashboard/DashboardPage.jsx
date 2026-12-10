import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card, { Empty } from '../../components/ui/Card.jsx';
import { Field, Input } from '../../components/ui/Field.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { addDays, weekdayOf } from '../../lib/dates.js';
import { fmtDate, todayDate } from '../../lib/format.js';
import { holidayName } from '../../lib/nswHolidays.js';
import { DEFAULT_CAPACITY, summarise } from '../../lib/workload.js';
import { useData } from '../../state/DataContext.jsx';
import DailyChart from './DailyChart.jsx';
import { periodRange } from './period.js';
import PeriodPicker from './PeriodPicker.jsx';
import LogForm from './LogForm.jsx';
import LogTable from './LogTable.jsx';
import MembersPanel from './MembersPanel.jsx';
import Stats from './Stats.jsx';
import WorkloadChart from './WorkloadChart.jsx';


// Ngày lễ rơi vào thứ 2 - 6 trong khoảng đang xem
function holidaysBetween(from, to) {
  const list = [];
  for (let d = from; d <= to && list.length < 20; d = addDays(d, 1)) {
    if (weekdayOf(d) < 5 && holidayName(d)) list.push(`${holidayName(d)} ${fmtDate(d)}`);
  }
  return list.join(', ');
}

export default function DashboardPage() {
  const { data, settings, saveShared } = useData();
  const [period, setPeriod] = useState(() => ({ mode: 'week', date: todayDate(), from: '', to: '' }));
  const [from, to] = period.mode === 'custom' ? [period.from, period.to] : periodRange(period.mode, period.date);
  const [capacity, setCapacity] = useState(() => settings.shared.capacity || DEFAULT_CAPACITY);
  const [popup, setPopup] = useState(''); // '' | 'log' | 'members'

  const saveCapacity = () => { if (Number(capacity) > 0 && Number(capacity) !== settings.shared.capacity) saveShared({ capacity: Number(capacity) }); };
  const summary = summarise(data.teamMembers, data.emailLogs, from, to, Number(capacity) || DEFAULT_CAPACITY, todayDate());
  const holidays = holidaysBetween(from, to);

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <PeriodPicker period={period} onChange={setPeriod} />
          <Field label="Capacity (points/day)"><Input type="number" min="1" className="w-28" value={capacity} onChange={(e) => setCapacity(e.target.value)} onBlur={saveCapacity} /></Field>
          <div className="ml-auto flex gap-2">
            <Button onClick={() => setPopup('members')}>Team members</Button>
            <Button variant="primary" disabled={!data.teamMembers.length} onClick={() => setPopup('log')}>＋ Add emails</Button>
          </div>
        </div>
      </Card>
      {popup === 'members' && <Modal title="Team members" onClose={() => setPopup('')}><MembersPanel /></Modal>}
      {popup === 'log' && <Modal title="Add emails" onClose={() => setPopup('')}><LogForm onSaved={() => setPopup('')} /></Modal>}
      {data.teamMembers.length ? (
        <>
          <p className="mb-3 text-[13px] text-muted">
            {summary.workingDays} working day(s) in this period (Monday to Friday, excluding NSW public holidays{holidays && `: ${holidays}`}).
          </p>
          <Stats summary={summary} />
          <WorkloadChart people={summary.people} capacity={Number(capacity) || DEFAULT_CAPACITY} />
          <DailyChart daily={summary.daily} />
          <LogTable logs={summary.logs} counted={summary.counted} />
        </>
      ) : <Empty>Start by adding your team in "Team members".</Empty>}
    </>
  );
}
