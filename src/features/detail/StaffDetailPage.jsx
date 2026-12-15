import { useCan } from '../../auth/SessionContext.jsx';
import { useState } from 'react';
import Badge, { PendingBadge } from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card, { Empty } from '../../components/ui/Card.jsx';
import { WeekInput } from '../../components/ui/Field.jsx';
import { Toolbar, Warning } from '../../components/ui/Notice.jsx';
import { awardReport } from '../../lib/award.js';
import IssueBadges from '../../components/ui/IssueBadges.jsx';
import FlagButton from '../overtime/FlagButton.jsx';
import ProfileCard from './ProfileCard.jsx';
import { REVIEWS, reviewValue, updatedWhenOf } from '../../lib/format.js';
import { shiftOwnedBy } from '../../lib/employees.js';
import { projectWeek } from '../../lib/recurrence.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import SwapSection from '../swap/SwapSection.jsx';
import { cn } from '../../lib/cn.js';
import ReviewSection from '../staff/ReviewSection.jsx';
import BusyTimes from './BusyTimes.jsx';
import PersonalCalendar from './PersonalCalendar.jsx';
import RecurringShifts from './RecurringShifts.jsx';
import BulkImport from './BulkImport.jsx';
import Simulation from './Simulation.jsx';
import Summary from './Summary.jsx';

const SECTIONS = [
  ['overview', 'Overview'],
  ['approval', 'Approval'],
  ['calendar', 'Schedule'],
  ['recurring', 'Recurring shifts'],
  ['busy', 'Busy times'],
  ['swap', 'Swap shift'],
  ['import', 'Simulation'],
];

export default function StaffDetailPage() {
  const { data } = useData();
  const { week, pickWeek, detailName, setTab, weekDate, detailSection: section, setDetailSection: setSection } = useUi();
  const { pasteImport } = useCan('staff');
  const [sim, setSim] = useState(null); // lịch mô phỏng { shifts, repeat }, không bao giờ lưu
  const employee = data.employees.find((e) => e.userName === detailName);
  const todo = employee ? REVIEWS.filter((r) => !reviewValue(employee, r)).length : 0; // mục duyệt còn thiếu
  const issues = employee ? awardReport(data, week).find((r) => r.employee === employee)?.issues || [] : []; // vi phạm SCHADS tuần đang xem
  const back = <Button onClick={() => setTab('staff')}>← Staff list</Button>;
  if (!employee) return <><Empty>No staff yet.</Empty>{back}</>;

  // Các ca (có ngày thật) dùng cho tuần bắt đầu từ `monday`
  const shiftsFor = (monday) => {
    if (sim && !sim.repeat) return sim.shifts;
    return projectWeek(sim ? sim.shifts : data.shifts.filter(shiftOwnedBy(data.employees, employee)), monday);
  };

  return (
    <>
      <Toolbar>
        <div className="flex items-center gap-3">
          <h2>{employee.userName}</h2>
          <PendingBadge employee={employee} />
          <FlagButton staff={employee.userName} />
          {employee.updatedBy && <span className="text-[13px] text-muted">Last updated by {employee.updatedBy} · {updatedWhenOf(employee)}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <WeekInput date={weekDate} onPick={pickWeek} />
          {back}
        </div>
      </Toolbar>
      {sim && (
        <Warning>
          Viewing a SIMULATED roster, nothing is saved. {sim.repeat
            ? 'The data covers only 1 week, so it is treated as repeating weekly.'
            : 'Shown on the exact dates in the data, without repeating.'}
        </Warning>
      )}
      <div className="grid grid-cols-[220px_minmax(0,1fr)] items-start gap-5 max-[800px]:grid-cols-1 max-[800px]:gap-0">
        <Card className="p-2! max-[800px]:flex max-[800px]:gap-1 max-[800px]:overflow-x-auto">
          <nav aria-label="Staff sections" className="flex flex-col gap-0.5 max-[800px]:flex-row">
            {SECTIONS.map(([id, label]) => (
              <button key={id} type="button" onClick={() => setSection(id)} aria-current={section === id ? 'page' : undefined}
                className={cn('rounded-lg px-3 py-2 text-left whitespace-nowrap', section === id ? 'bg-brand/15 font-semibold text-brand-text' : 'hover:bg-surface-2')}>
                {label}
                {id === 'approval' && todo > 0 && <Badge tone="warn" className="ml-2">{todo}</Badge>}
                {id === 'overview' && (
                  <IssueBadges className="ml-2" breach={issues.filter((i) => i.level === 'high').length} check={issues.filter((i) => i.level !== 'high').length} />
                )}
              </button>
            ))}
          </nav>
        </Card>
        <div>
          {section === 'overview' && (
            <>
              <ProfileCard employee={employee} />
              <Summary employee={employee} shiftsFor={shiftsFor} simulated={!!sim} />
            </>
          )}
          {section === 'approval' && <ReviewSection employee={employee} />}
          {section === 'calendar' && (
            <>
              <PersonalCalendar employee={employee} shiftsFor={shiftsFor} />
              {pasteImport && <BulkImport employee={employee} />}
            </>
          )}
          {section === 'recurring' && <RecurringShifts employee={employee} />}
          {section === 'busy' && <BusyTimes employee={employee} />}
          {section === 'swap' && <SwapSection employee={employee} />}
          {section === 'import' && (
            <>
              <Simulation employee={employee} active={!!sim} onChange={setSim} />
            </>
          )}
        </div>
      </div>
    </>
  );
}
