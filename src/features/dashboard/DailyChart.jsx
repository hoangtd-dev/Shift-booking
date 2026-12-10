import Card from '../../components/ui/Card.jsx';
import { fmtDate } from '../../lib/format.js';
import { TASKS } from '../../lib/workload.js';
import Legend from './Legend.jsx';

export default function DailyChart({ daily }) {
  const max = Math.max(1, ...daily.map((d) => d.points));
  return (
    <Card title="Team points per working day">
      <Legend />
      <div className="flex h-48 items-end gap-1 overflow-x-auto border-b border-line">
        {daily.map((d) => (
          <div key={d.date} className="flex h-full min-w-6 flex-1 flex-col items-center justify-end"
            title={`${fmtDate(d.date)}: ${d.emails} emails, ${d.points} points (${TASKS.map((t) => `${d[t.id]} ${t.label.toLowerCase()}`).join(', ')})`}>
            <span className="text-[11px] text-muted">{d.points || ''}</span>
            <div className="flex w-full max-w-9 flex-col-reverse gap-0.5 overflow-hidden rounded-t" style={{ height: `${(d.points / max) * 85}%` }}>
              {TASKS.filter((t) => d[t.id]).map((t) => <div key={t.id} style={{ background: t.color, flexGrow: d[t.id] * t.points }} />)}
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-1 overflow-hidden text-[11px] text-muted">
        {daily.map((d) => <span key={d.date} className="min-w-6 flex-1 text-center">{daily.length > 16 ? d.date.slice(8) : `${d.date.slice(8)}/${d.date.slice(5, 7)}`}</span>)}
      </div>
    </Card>
  );
}
