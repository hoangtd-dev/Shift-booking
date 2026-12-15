import { useEffect, useMemo, useState } from 'react';
import { useCan } from '../../auth/SessionContext.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import { WeekInput } from '../../components/ui/Field.jsx';
import Button from '../../components/ui/Button.jsx';
import { Toolbar } from '../../components/ui/Notice.jsx';
// import { groupByRegion, UNKNOWN_REGION } from '../../lib/regions.js';
import { api } from '../../lib/api.js';
import { todayDate } from '../../lib/format.js';
import { overviewStats } from '../../lib/overview.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
// import CoverageGrid from './CoverageGrid.jsx';
import KpiTiles from './KpiTiles.jsx';
import Tickets from './Tickets.jsx';
import NeedsAttention from './NeedsAttention.jsx';
import WorkloadBars from './WorkloadBars.jsx';

export default function OverviewPage({ active }) {
  const { data } = useData();
  const { week, pickWeek, setTab, openDetail, weekDate } = useUi();
  const admin = useCan('dashboard').view;
  // chỉ tính khi đang xem trang (các trang luôn được giữ trong bộ nhớ)
  // flag và giờ đã import (mọi role đọc được), tải lại mỗi lần mở Overview
  const [overtime, setOvertime] = useState(null);
  useEffect(() => { if (active) api('/api/overtime').then(setOvertime).catch(() => setOvertime(null)); }, [active]);
  const stats = useMemo(() => (active ? overviewStats(data, week, overtime) : null), [active, data, week, overtime]);
  // Tạm ẩn khối "Coverage this week": bỏ comment các dòng liên quan bên dưới để hiện lại
//   const [region, setRegion] = useState('');
//   const groups = useMemo(() => (active ? groupByRegion(data).filter((g) => g.region !== UNKNOWN_REGION) : []), [active, data]);
//   const cells = useMemo(() => (active && admin ? coverage(data, week, region) : null), [active, admin, data, week, region]);
  if (!active) return null;
  if (!data.employees.length) return <Empty>No staff yet. Add staff or import data in Settings first.</Empty>;

//   const pad = (h) => String(h).padStart(2, '0');
//   const searchHour = (day, hour) => {
//     changeSearch({ days: [day], start: `${pad(hour)}:00`, hours: '1' });
//     setTab('search');
//   };

  return (
    <>
      <Toolbar>
        <h2>Overview</h2>
        <div className="flex flex-wrap items-center gap-3">
          <WeekInput date={weekDate} onPick={pickWeek} />
          <Button onClick={() => pickWeek(todayDate())}>This week</Button>
        </div>
      </Toolbar>
      <KpiTiles stats={stats} admin={admin} go={setTab} />
      <Tickets active={active} open={(employee) => openDetail(employee, 'calendar')} />
      <NeedsAttention stats={stats} go={setTab} open={(employee) => openDetail(employee)} />
      <WorkloadBars week={stats.workload} fortnight={stats.workloadFortnight} open={(employee) => openDetail(employee)} />
      {/* {admin && <CoverageGrid cells={cells} staff={region ? groups.find((g) => g.region === region)?.people.length || 0 : data.employees.length}
        regions={groups.map((g) => g.region)} region={region} onRegion={setRegion} onPick={searchHour} />} */}
    </>
  );
}
