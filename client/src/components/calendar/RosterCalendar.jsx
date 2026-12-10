import FullCalendar from '@fullcalendar/react';
import enLocale from '@fullcalendar/core/locales/en-gb';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import { useState } from 'react';
import { cn } from '../../lib/cn.js';
import { addDays } from '../../lib/dates.js';
import { DAYS } from '../../lib/format.js';
import Chip from './Chip.jsx';

/* Lịch 1 hoặc 2 tuần bắt đầu từ `week`. getEvents(from, to) trả về sự kiện trong khoảng [from, to). */
export default function RosterCalendar({ week, weeks, getEvents, hideDates, onShiftClick, onDayClick }) {
  const [narrow] = useState(() => window.innerWidth < 700);
  return (
    <div className={cn('roster-calendar', hideDates && 'hide-dates', onDayClick && 'clickable')}>
      <FullCalendar
        key={`${week}-${weeks}`}
        plugins={[dayGridPlugin, listPlugin, interactionPlugin]}
        locale={enLocale}
        timeZone="UTC" // giữ nguyên ngày ghi trong dữ liệu
        firstDay={1}
        initialDate={week}
        initialView="span"
        views={{
          span: {
            type: narrow ? 'list' : 'dayGrid',
            duration: { weeks },
            dateAlignment: 'week',
            ...(narrow && {
              listDayFormat: weeks === 2 ? { weekday: 'long', day: 'numeric', month: 'numeric' } : { weekday: 'long' },
              listDaySideFormat: false,
            }),
          },
        }}
        headerToolbar={false}
        height="auto"
        dayHeaderContent={(info) => DAYS[(info.date.getUTCDay() + 6) % 7]}
        eventOrder="order,sortKey"
        events={getEvents(week, addDays(week, weeks * 7))}
        eventContent={(info) => <Chip {...info.event.extendedProps} />}
        eventClick={(info) => { const { shift } = info.event.extendedProps; if (shift) onShiftClick?.(shift); }}
        dateClick={onDayClick && ((info) => onDayClick(info.dateStr.slice(0, 10)))}
      />
    </div>
  );
}
