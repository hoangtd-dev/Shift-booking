import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { TASKS } from '../../lib/workload.js';
import Legend from './Legend.jsx';

const STATUS = { over: ['bad', '▲ Overloaded'], normal: ['ok', '✓ Balanced'], light: ['warn', '▼ Light'], none: ['neutral', 'No data'] };
const round = (n) => Math.round(n * 10) / 10;

export default function WorkloadChart({ people, capacity }) {
  const max = Math.max(capacity * 1.2, ...people.map((p) => p.average));
  return (
    <Card title="Workload by person">
      <p className="mb-2 text-[13px] text-muted">
        Average points per working day so far (days off excluded, days without entries count as 0). The dashed line is the capacity of {capacity}. Over it is overloaded, under {round(capacity * 0.6)} is light.
      </p>
      <Legend />
      {people.map((p) => (
        <div key={p.member.id} className="grid grid-cols-[140px_minmax(0,1fr)_120px] items-center gap-3 border-t border-line py-2.5 max-[800px]:grid-cols-1 max-[800px]:gap-1">
          <strong className="truncate">{p.member.name}</strong>
          <div>
            <div className="relative h-5">
              <div className="flex h-full gap-0.5 overflow-hidden rounded-r" style={{ width: `${(p.average / max) * 100}%` }}>
                {TASKS.filter((t) => p[t.id]).map((t) => (
                  <div key={t.id} title={`${t.label}: ${p[t.id]} emails, ${p[t.id] * t.points} points`}
                    style={{ background: t.color, flexGrow: p[t.id] * t.points }} />
                ))}
              </div>
              <div className="absolute -inset-y-1 border-l border-dashed border-ink/60" style={{ left: `${(capacity / max) * 100}%` }} />
            </div>
            <div className="mt-1 text-[12.5px] text-muted">
              <span className="font-semibold text-ink">{round(p.average)} pt/day</span> · {p.emails} emails · {round(p.points)} pt over {p.days} working day(s)
              {p.daysOff > 0 && ` · ${p.daysOff} day(s) off`}
              {p.overDays > 0 && ` · ${p.overDays} day(s) over capacity`}
              {p.emails > 0 && ` · ${TASKS.map((t) => `${p[t.id]} ${t.label.toLowerCase()}`).join(', ')}`}
            </div>
          </div>
          <Badge tone={STATUS[p.status][0]} className="justify-self-start">{STATUS[p.status][1]}</Badge>
        </div>
      ))}
    </Card>
  );
}
