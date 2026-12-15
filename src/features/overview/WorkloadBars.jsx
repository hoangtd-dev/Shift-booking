import { useState } from 'react';
import Card from '../../components/ui/Card.jsx';
import HoursList from '../../components/ui/HoursList.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import { HEAVY_HOURS, WEEKLY_LIMIT } from '../../lib/overview.js';

const PERIODS = [['week', 'Week'], ['fortnight', 'Fortnight']];

// Giờ làm của những người nhiều giờ, theo tuần hoặc 2 tuần; vạch đứng là mốc của Warnings (38 giờ/tuần, 76 giờ/2 tuần)
export default function WorkloadBars({ week, fortnight, open }) {
  const [period, setPeriod] = useState('week');
  const double = period === 'fortnight';
  const rows = double ? fortnight : week;
  const factor = double ? 2 : 1;
  const limit = WEEKLY_LIMIT * factor;
  const from = HEAVY_HOURS * factor;
  const span = double ? 'fortnight' : 'week';
  return (
    <Card title={`Hours this ${span} (${rows.length})`}>
      <Segmented options={PERIODS} value={period} onChange={setPeriod} />
      <p className="mb-3 text-[13px] text-muted">
        {rows.length} staff: {from} h or more, plus flagged staff (⚑). Each week takes the higher of roster and imported hours. The line marks {limit} h per {span}.{double && ' Fortnight = the selected week and the next one.'}
      </p>
      <HoursList rows={rows} limit={limit} open={open} empty={`Nobody has ${from} h or more this ${span}.`} />
    </Card>
  );
}
