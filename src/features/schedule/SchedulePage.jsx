import { useCan } from '../../auth/SessionContext.jsx';
import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { Toolbar } from '../../components/ui/Notice.jsx';
import { WeekInput } from '../../components/ui/Field.jsx';
import { mondayOf, weekdayOf } from '../../lib/dates.js';
import { sortedNames } from '../../lib/employees.js';
import { todayDate } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import BulkImport from '../detail/BulkImport.jsx';
import AddShiftForm from './AddShiftForm.jsx';
import PeopleList from './PeopleList.jsx';
import ScheduleCalendar from './ScheduleCalendar.jsx';
import ScheduleTable from './ScheduleTable.jsx';
import { weekShifts } from './weekShifts.js';
import { useDeleteShift } from './useDeleteShift.js';

export default function SchedulePage({ active }) {
  const { data, commit } = useData();
  const { edit, remove, pasteImport } = useCan('schedule');
  const { week, pickWeek, setTab, changeSearch } = useUi();
  const [choice, setChoice] = useState(null); // null = người đầu tiên, '' = tất cả
  const [term, setTerm] = useState('');
  const [asTable, setAsTable] = useState(false);

  const names = sortedNames(data.employees);
  const selected = choice === null || (choice && !names.includes(choice)) ? names[0] || '' : choice;
  const employee = data.employees.find((e) => e.userName === selected);
  const list = weekShifts(data, week, selected);
  const deleteShift = useDeleteShift(selected);

  // TẠM THỜI: ca không có địa chỉ -> loại "Travel paid", swap possible (áp cho dữ liệu hiện có)
  const noLocation = data.shifts.filter((s) => !(s.eventScheduleAddress || '').trim()
    && (s.clientType !== 'Travel paid' || s.swap !== 'possible'));
  const markTravel = () => {
    if (!confirm(`Set ${noLocation.length} shift(s) with no location to type "Travel paid" and swap "Possible"?`)) return;
    const ids = new Set(noLocation);
    commit({ shifts: data.shifts.map((s) => (ids.has(s) ? { ...s, clientType: 'Travel paid', swap: 'possible' } : s)) });
  };

  const searchDay = (date) => {
    pickWeek(mondayOf(date));
    changeSearch({ days: [weekdayOf(date)] });
    setTab('search');
  };

  return (
    <div className="grid grid-cols-[260px_minmax(0,1fr)] items-start gap-5 max-[800px]:grid-cols-1 max-[800px]:gap-0">
      <PeopleList names={names} selected={selected} onSelect={setChoice} term={term} onTerm={setTerm} />
      <div>
        <Toolbar>
          <div>
            <h2>{selected || 'All staff'}</h2>
            <p className="text-[13px] text-muted">
              {data.shifts.length ? `${list.length} shift(s) this week`
                : 'No shifts saved yet. Add one with "＋ Add shift" or from a staff member\'s page.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <WeekInput week={week} onPick={pickWeek} />
            <Button onClick={() => { setChoice(''); setTerm(''); pickWeek(todayDate()); }}>Clear filter</Button>
            <Button onClick={() => setAsTable(!asTable)}>{asTable ? 'Calendar view' : 'Table view'}</Button>
          </div>
        </Toolbar>
        {edit && <AddShiftForm onAdded={setChoice} />}
        {remove && noLocation.length > 0 && (
          <div className="mb-3.5"><Button onClick={markTravel}>Set {noLocation.length} no-location shift(s) to Travel paid (possible)</Button></div>
        )}
        {asTable && <ScheduleTable shifts={list} onDelete={remove ? deleteShift : null} />}
        {!asTable && active && <ScheduleCalendar selected={selected} onShiftClick={remove ? deleteShift : null} onDayClick={searchDay} />}
        {pasteImport && (employee
          ? <BulkImport employee={employee} />
          : <p className="mt-4 text-[13px] text-muted">Select a staff member to import shifts for them (super admin).</p>)}
      </div>
    </div>
  );
}
