import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card, { Empty } from '../../components/ui/Card.jsx';
import { Field, Input } from '../../components/ui/Field.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { addDays, mondayOf } from '../../lib/dates.js';
import { todayDate } from '../../lib/format.js';
import { DEFAULT_CAPACITY, summarise } from '../../lib/workload.js';
import { useData } from '../../state/DataContext.jsx';
import DailyChart from './DailyChart.jsx';
import LogForm from './LogForm.jsx';
import LogTable from './LogTable.jsx';
import MembersPanel from './MembersPanel.jsx';
import Stats from './Stats.jsx';
import WorkloadChart from './WorkloadChart.jsx';

const CAPACITY_KEY = 'emailCapacity';

function presets() {
  const today = todayDate();
  const monday = mondayOf(today);
  return [
    ['This week', monday, addDays(monday, 6)],
    ['Last 2 weeks', addDays(monday, -7), addDays(monday, 6)],
    ['This month', `${today.slice(0, 7)}-01`, today],
  ];
}

export default function DashboardPage() {
  const { data } = useData();
  const [[from, to], setRange] = useState(() => presets()[0].slice(1));
  const [capacity, setCapacity] = useState(() => Number(localStorage.getItem(CAPACITY_KEY)) || DEFAULT_CAPACITY);
  const [popup, setPopup] = useState(''); // '' | 'log' | 'members'

  const changeCapacity = (value) => {
    setCapacity(value);
    if (Number(value) > 0) localStorage.setItem(CAPACITY_KEY, value);
  };
  const summary = summarise(data.teamMembers, data.emailLogs, from, to, Number(capacity) || DEFAULT_CAPACITY);

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          {presets().map(([label, a, b]) => (
            <Button key={label} variant={a === from && b === to ? 'success' : 'default'} onClick={() => setRange([a, b])}>{label}</Button>
          ))}
          <Field label="From"><Input type="date" value={from} onChange={(e) => e.target.value && setRange([e.target.value, to])} /></Field>
          <Field label="To"><Input type="date" value={to} onChange={(e) => e.target.value && setRange([from, e.target.value])} /></Field>
          <Field label="Capacity (points/day)"><Input type="number" min="1" className="w-28" value={capacity} onChange={(e) => changeCapacity(e.target.value)} /></Field>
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
          <Stats summary={summary} />
          <WorkloadChart people={summary.people} capacity={Number(capacity) || DEFAULT_CAPACITY} />
          <DailyChart daily={summary.daily} />
          <LogTable logs={summary.logs} />
        </>
      ) : <Empty>Start by adding your team in "Team members".</Empty>}
    </>
  );
}
