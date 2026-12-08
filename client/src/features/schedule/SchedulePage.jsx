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
import AddShiftForm from './AddShiftForm.jsx';
import PeopleList from './PeopleList.jsx';
import ScheduleCalendar from './ScheduleCalendar.jsx';
import ScheduleTable from './ScheduleTable.jsx';
import { weekShifts } from './weekShifts.js';
import { useDeleteShift } from './useDeleteShift.js';

export default function SchedulePage({ active }) {
  const { data } = useData();
  const { edit } = useCan('schedule');
  const canSearch = useCan('search').view;
  const { week, pickWeek, setTab, changeSearch } = useUi();
  const [choice, setChoice] = useState(null); // null = người đầu tiên, '' = tất cả
  const [term, setTerm] = useState('');
  const [asTable, setAsTable] = useState(false);

  const names = sortedNames(data.employees);
  const selected = choice === null || (choice && !names.includes(choice)) ? names[0] || '' : choice;
  const list = weekShifts(data, week, selected);
  const deleteShift = useDeleteShift(selected);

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
            <h2>{selected || 'Tất cả nhân viên'}</h2>
            <p className="text-[13px] text-muted">
              {data.shifts.length ? `${list.length} ca trong tuần này`
                : 'Chưa có ca nào được lưu. Thêm ca ở "＋ Thêm ca làm" hoặc trang chi tiết nhân viên.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <WeekInput week={week} onPick={pickWeek} />
            <Button onClick={() => { setChoice(''); setTerm(''); pickWeek(todayDate()); }}>Bỏ lọc</Button>
            <Button onClick={() => setAsTable(!asTable)}>{asTable ? 'Xem dạng lịch' : 'Xem dạng bảng'}</Button>
          </div>
        </Toolbar>
        {edit && <AddShiftForm onAdded={setChoice} />}
        {asTable && <ScheduleTable shifts={list} onDelete={edit ? deleteShift : null} />}
        {!asTable && active && <ScheduleCalendar selected={selected} onShiftClick={edit ? deleteShift : null} onDayClick={canSearch ? searchDay : null} />}
      </div>
    </div>
  );
}
