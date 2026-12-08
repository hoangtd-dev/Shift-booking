import { TASKS } from '../../lib/workload.js';

export default function Legend() {
  return (
    <div className="mb-3 flex flex-wrap gap-4 text-[13px] text-muted">
      {TASKS.map((t) => (
        <span key={t.id} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: t.color }} />{t.label} ({t.points} pt)
        </span>
      ))}
    </div>
  );
}
