import { useCan } from '../../auth/SessionContext.jsx';
import { useState } from 'react';
import { PendingBadge } from '../../components/ui/Badge.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import Button from '../../components/ui/Button.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import { WeekInput } from '../../components/ui/Field.jsx';
import { Toolbar, Warning } from '../../components/ui/Notice.jsx';
import { isPending } from '../../lib/format.js';
import { shiftOwnedBy } from '../../lib/employees.js';
import { projectWeek } from '../../lib/recurrence.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import { useApprove } from '../staff/useApprove.js';
import BulkImport from './BulkImport.jsx';
import BusyTimes from './BusyTimes.jsx';
import PersonalCalendar from './PersonalCalendar.jsx';
import RecurringShifts from './RecurringShifts.jsx';
import Simulation from './Simulation.jsx';
import Summary from './Summary.jsx';

export default function StaffDetailPage() {
  const { data } = useData();
  const { week, pickWeek, detailName, setTab } = useUi();
  const approve = useApprove();
  const { edit, approve: canApprove } = useCan('staff');
  const [sim, setSim] = useState(null); // lịch mô phỏng { shifts, repeat }, không bao giờ lưu
  const employee = data.employees.find((e) => e.userName === detailName);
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
          <Avatar name={employee.userName} />
          <h2>{employee.userName}</h2>
          <PendingBadge employee={employee} />
          {canApprove && isPending(employee) && <Button size="sm" variant="success" onClick={() => approve(employee)}>Approve</Button>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <WeekInput week={week} onPick={pickWeek} />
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
      <Simulation employee={employee} active={!!sim} onChange={setSim} />
      <Summary employee={employee} shiftsFor={shiftsFor} simulated={!!sim} />
      <PersonalCalendar employee={employee} shiftsFor={shiftsFor} />
      <RecurringShifts employee={employee} />
      <BusyTimes employee={employee} />
      {edit && <BulkImport employee={employee} />}
    </>
  );
}
