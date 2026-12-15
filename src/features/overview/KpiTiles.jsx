import { cn } from '../../lib/cn.js';
import { hoursText } from '../../lib/format.js';

import { HEAVY_HOURS } from '../../lib/overview.js';

const TONE = { ok: 'text-ink', warn: 'text-warn', bad: 'text-bad' };

function Tile({ label, value, note, tone = 'ok', onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick}
      className={cn('flex flex-col gap-1 rounded-2xl border border-line bg-surface p-4 text-left',
        onClick && 'transition hover:border-line-strong hover:bg-surface-2')}>
      <span className="text-xs font-medium text-muted">{label}</span>
      <strong className={cn('text-[28px] leading-none', TONE[tone])}>{value}</strong>
      <span className="min-h-4 text-xs text-muted">{note}</span>
    </Tag>
  );
}

// Ô số liệu của tuần; admin thấy đủ, staff không thấy ô Staff. Bấm để sang trang chi tiết.
export default function KpiTiles({ stats, admin, go }) {
  const breach = stats.warned.filter((r) => r.issues.some((i) => i.level === 'high')).length;
  return (
    <div className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
      {admin && <Tile label="Staff" value={stats.staff} note="in the staff list" onClick={() => go('staff')} />}
      <Tile label="Pending approval" value={stats.pending.length} tone={stats.pending.length ? 'warn' : 'ok'}
        note={stats.pending.length ? 'need review' : 'all approved'} onClick={() => go('staff')} />
      <Tile label="Shifts this week" value={stats.shifts} note={hoursText(stats.hours)} onClick={() => go('schedule')} />
      <Tile label="On leave" value={stats.onLeave} note="staff this week" onClick={() => go('leave')} />
      <Tile label={`${HEAVY_HOURS} h or more`} value={stats.workload.filter((r) => r.hours >= HEAVY_HOURS).length} note="staff this week" />
      <Tile label="Award warnings" note={stats.warned.length ? 'staff: breach · check' : 'none'} onClick={() => go('award')}
        value={stats.warned.length ? <><span className="text-bad">{breach}</span><span className="px-2 text-muted">·</span><span className="text-warn">{stats.warned.length - breach}</span></> : 0} />
    </div>
  );
}
