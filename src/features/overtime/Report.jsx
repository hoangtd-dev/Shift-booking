import { createPortal } from 'react-dom';
import { periodEnd } from '../../lib/overtime.js';
import { fmtDate, todayDate } from '../../lib/format.js';

export const signed = (n) => (n > 0 ? `+${n}` : `${n}`);
export const trend = (c) => (c.change === null ? '—' : c.change === 0 ? '0' : `${c.change > 0 ? '▲' : '▼'} ${signed(c.change)}${c.percent === null ? '' : ` (${signed(c.percent)}%)`}`);

/* Bản in (ẩn trên màn hình, chỉ hiện khi in / lưu PDF): giờ của những người được flag, tăng giảm so với kỳ trước
   và giờ của các kỳ gần nhất. rows [{ name, comparison }] */
export default function Report({ period, previous, history, rows, limit }) {
  const sum = (key) => Math.round(rows.reduce((n, r) => n + (r.comparison[key] || 0), 0) * 100) / 100;
  const cell = 'border border-neutral-400 px-2 py-1 text-right';
  const range = (p) => `${fmtDate(p.start)} – ${fmtDate(periodEnd(p))}`;
  return createPortal(
    <div className="print-report">
      <h1 className="text-xl font-bold">Overtime flag report</h1>
      <p>{period.weeks === 2 ? 'Fortnight' : 'Week'} {range(period)}{previous ? ` · compared with ${range(previous)}` : ' · no earlier period to compare'}</p>
      <p>Printed {fmtDate(todayDate())} · {rows.length} flagged staff · {rows.filter((r) => r.comparison.now > limit).length} over {limit} h
        {previous && ` · ${rows.filter((r) => r.comparison.change > 0).length} increased, ${rows.filter((r) => r.comparison.change < 0).length} decreased`}</p>
      <table className="mt-3 w-full border-collapse text-[12px]">
        <thead>
          <tr>
            <th className={`${cell} text-left!`}>Staff member</th>
            {history.map((p) => <th key={p.id} className={cell}>{fmtDate(p.start)}</th>)}
            <th className={cell}>Change (h)</th>
            <th className={cell}>Over {limit} h</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <td className={`${cell} text-left!`}>{r.name}</td>
              {history.map((p) => <td key={p.id} className={cell}>{p.hours[r.name] || 0}</td>)}
              <td className={cell}>{trend(r.comparison)}</td>
              <td className={cell}>{r.comparison.now > limit ? `+${Math.round((r.comparison.now - limit) * 100) / 100}` : '—'}</td>
            </tr>
          ))}
          <tr className="font-bold">
            <td className={`${cell} text-left!`}>Total</td>
            {history.map((p) => <td key={p.id} className={cell}>{Math.round(rows.reduce((n, r) => n + (p.hours[r.name] || 0), 0) * 100) / 100}</td>)}
            <td className={cell}>{previous ? signed(sum('change')) : '—'}</td>
            <td className={cell} />
          </tr>
        </tbody>
      </table>
    </div>,
    document.body,
  );
}
