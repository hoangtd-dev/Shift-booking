import { useState } from 'react';
import { busyEvents, freeEvents, leaveEvents, shiftEvent } from '../../components/calendar/events.js';
import RosterCalendar from '../../components/calendar/RosterCalendar.jsx';
import Card from '../../components/ui/Card.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import { addDays } from '../../lib/dates.js';
import { suburb } from '../../lib/format.js';
import { buildMatcher } from '../../lib/names.js';
import { withoutLeave } from '../../lib/recurrence.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';

export default function PersonalCalendar({ employee, shiftsFor }) {
  const { data } = useData();
  const { week } = useUi();
  const [weeks, setWeeks] = useState(2);

  const getEvents = (from, to) => {
    // gộp ca của cả hai tuần, bỏ bản lặp
    const all = new Map();
    for (const monday of [week, addDays(week, 7)]) {
      for (const s of withoutLeave(data, shiftsFor(monday))) all.set(`${s.id}|${s.originalShiftStart}`, s);
    }
    const shifts = [...all.values()];
    const match = buildMatcher(data.employees);
    return [
      ...shifts.filter((s) => s.originalShiftStart.slice(0, 10) >= from && s.originalShiftStart.slice(0, 10) < to)
        .map((s) => shiftEvent(s, suburb(s.eventScheduleAddress))),
      ...busyEvents(employee, from, to),
      ...leaveEvents(data.holidays.filter((h) => match(h.name).includes(employee)), from, to),
      ...freeEvents({ ...data, shifts }, employee, from, to),
    ];
  };

  return (
    <Card>
      <Segmented options={[[1, '1 week'], [2, '2 weeks']]} value={weeks} onChange={setWeeks} />
      <RosterCalendar week={week} weeks={weeks} getEvents={getEvents} />
    </Card>
  );
}
