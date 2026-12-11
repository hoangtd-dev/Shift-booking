import { busyBlocks, freeSlots } from '../../lib/availability.js';
import { addDays } from '../../lib/dates.js';
import { suburb, timeRange } from '../../lib/format.js';
import { isCancelled, isTravel } from '../../lib/shifts.js';

const event = (start, order, props) => ({ title: props.title, start, allDay: true, order, extendedProps: props });

export const shiftEvent = (s, detail, tip) => ({
  ...event(s.originalShiftStart.slice(0, 10), 1, {
    kind: isTravel(s) ? 'travel' : 'shift',
    cancelled: isCancelled(s),
    title: timeRange(s),
    detail: isCancelled(s) ? `Cancelled · ${suburb(s.eventScheduleAddress)}` : detail,
    tip,
    shift: s,
  }),
  sortKey: s.originalShiftStart,
});

export function leaveEvents(holidays, from, to, detailOf = () => '') {
  const events = [];
  for (const x of holidays) {
    for (let d = x.startDate > from ? x.startDate : from; d <= x.endDate && d < to; d = addDays(d, 1)) {
      events.push(event(d, 0, { kind: 'leave', title: 'Leave', detail: detailOf(x) }));
    }
  }
  return events;
}

export const busyEvents = (employee, from, to) => busyBlocks(employee, from, to).map((b) => {
  const range = timeRange(b);
  return {
    ...event(b.originalShiftStart.slice(0, 10), 1, {
      kind: 'personal',
      title: range === '00:00 - 00:00' ? 'Busy all day' : range,
      detail: b.note || 'Personal',
    }),
    sortKey: b.originalShiftStart,
  };
});

export function freeEvents(data, employee, from, to) {
  const days = new Map();
  for (const f of freeSlots(data, employee, from, to)) {
    const d = f.start.slice(0, 10);
    days.set(d, (days.get(d) || []).concat(`${f.start.slice(11)} - ${f.end.slice(11)}`));
  }
  return [...days].map(([d, ranges]) => {
    const all = ranges[0] === '06:00 - 22:00';
    return event(d, 2, { kind: 'free', center: all, title: all ? 'Free all day' : 'Free', detail: all ? '' : ranges.join(', ') });
  });
}
