import Card from '../../components/ui/Card.jsx';
import { COVERAGE_FROM, COVERAGE_TO } from '../../lib/overview.js';
import { DAYS } from '../../lib/format.js';

const hours = Array.from({ length: COVERAGE_TO - COVERAGE_FROM }, (_, i) => COVERAGE_FROM + i);
const pad = (h) => String(h).padStart(2, '0');

/* Độ phủ: số staff rảnh trọn từng giờ. Màu đậm = nhiều người; ô trống = không ai rảnh. Bấm ô để tìm staff giờ đó. */
export default function CoverageGrid({ cells, staff, regions, region, onRegion, onPick }) {
  return (
    <Card title={`Coverage this week${region ? ` · ${region}` : ''}`}>
      <label className="mb-3 flex items-center gap-2 text-[13px] text-muted">Area
        <select value={region} onChange={(e) => onRegion(e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-1 text-ink">
          <option value="">All areas</option>
          {regions.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <span>{staff} staff</span>
      </label>
      <p className="mb-3 text-[13px] text-muted">Staff free for the whole hour. Darker = more people; 0 = nobody. Click a cell to search that hour.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-separate border-spacing-0.5 text-center text-xs">
          <thead>
            <tr>
              <th className="w-12" />
              {DAYS.map((d) => <th key={d} className="pb-1 font-semibold text-muted">{d.slice(0, 3)}</th>)}
            </tr>
          </thead>
          <tbody>
            {hours.map((h) => (
              <tr key={h}>
                <th className="pr-1.5 text-right font-normal text-muted">{pad(h)}:00</th>
                {DAYS.map((d, day) => {
                  const n = cells[day][h - COVERAGE_FROM];
                  const share = staff ? n / staff : 0;
                  return (
                    <td key={d} className="p-0">
                      <button type="button" aria-label={`${d} ${pad(h)}:00, ${n} staff free`} onClick={() => onPick(day, h)}
                        className="h-6 w-full rounded text-ink hover:outline hover:outline-brand"
                        style={{ background: n ? `color-mix(in srgb, var(--color-brand) ${Math.round(12 + share * 68)}%, transparent)` : 'var(--color-surface-2)' }}>
                        {n || ''}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
