import { useState } from 'react';
import Chip from '../../components/calendar/Chip.jsx';
import { busyEvents, freeEvents, leaveEvents, shiftEvent } from '../../components/calendar/events.js';
import RosterCalendar from '../../components/calendar/RosterCalendar.jsx';
import Card from '../../components/ui/Card.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import { addDays } from '../../lib/dates.js';
import { staffNames, suburb, timeRange } from '../../lib/format.js';
import { projectWeek, withoutLeave } from '../../lib/recurrence.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import { nameFilter, weekShifts } from './weekShifts.js';

export default function ScheduleCalendar({ selected, onShiftClick, onDayClick }) {
  const { data } = useData();
  const { week } = useUi();
  const [weeks, setWeeks] = useState(1);

  const getEvents = (from, to) => {
    const mondays = weeks === 2 ? [week, addDays(week, 7)] : [week];
    const events = mondays.flatMap((m) => weekShifts(data, m, selected)).map((s) => shiftEvent(s,
      selected ? suburb(s.eventScheduleAddress) : `${staffNames(s)} · ${suburb(s.eventScheduleAddress)}`,
      `${staffNames(s)}\n${timeRange(s)}\n${s.eventScheduleAddress}\n${s.clientType}`));
    const shown = nameFilter(data.employees, selected);
    events.push(...leaveEvents(data.holidays.filter((h) => shown(h.name)), from, to, (h) => (selected ? '' : h.name)));
    const employee = data.employees.find((e) => e.userName === selected);
    if (employee) {
      const view = { ...data, shifts: withoutLeave(data, projectWeek(data.shifts, week)) };
      if (weeks === 2) view.shifts = view.shifts.concat(withoutLeave(data, projectWeek(data.shifts, addDays(week, 7))));
      events.push(...busyEvents(employee, from, to), ...freeEvents(view, employee, from, to));
    }
    return events;
  };

  return (
    <Card>
      <Segmented options={[[1, '1 tuần'], [2, '2 tuần']]} value={weeks} onChange={setWeeks} />
      <div className="mb-4 flex flex-wrap items-center gap-2 *:flex-none">
        <Chip kind="shift" title="Ca làm" />
        <Chip kind="free" title="Rảnh (06:00 - 22:00)" />
        <Chip kind="leave" title="Nghỉ phép" />
        <Chip kind="personal" title="Bận riêng" />
        <span className="text-[13px] text-muted max-[800px]:hidden">{[onShiftClick && 'Bấm vào ca để xóa.', onDayClick && 'Bấm chỗ trống để tìm ai rảnh.'].filter(Boolean).join(' ')}</span>
      </div>
      <RosterCalendar week={week} weeks={weeks} hideDates={weeks === 1} getEvents={getEvents}
        onShiftClick={onShiftClick} onDayClick={onDayClick} />
    </Card>
  );
}
