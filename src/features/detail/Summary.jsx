import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { checklist } from '../../lib/award.js';
import { addDays } from '../../lib/dates.js';
import { fmtDate, hoursText } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';

const MARKS = { pass: ['ok', '✓ Đạt'], warn: ['warn', '! Cần kiểm tra'], fail: ['bad', '✕ Vi phạm'], skip: ['neutral', 'Không áp dụng'] };

const Stat = ({ label, value }) => (
  <div className="flex flex-col gap-1 rounded-2xl border border-line bg-surface px-4.5 py-4">
    <span className="text-[13px] text-muted">{label}</span>
    <strong className="text-2xl">{value}</strong>
  </div>
);

export default function Summary({ employee, shiftsFor, simulated }) {
  const { data } = useData();
  const { week } = useUi();
  const result = checklist(data, employee, week, shiftsFor);
  const bad = result.items.filter((i) => i.status === 'fail' || i.status === 'warn').length;
  return (
    <>
      <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
        <Stat label={`Tuần 1 (từ ${fmtDate(week)})`} value={hoursText(result.weeks[0])} />
        <Stat label={`Tuần 2 (từ ${fmtDate(addDays(week, 7))})`} value={hoursText(result.weeks[1])} />
        <Stat label="Tổng 2 tuần" value={hoursText(result.fortnight)} />
        <Stat label="Ngày broken shift (tuần 1 / 2)" value={result.broken.join(' / ')} />
      </div>
      <Card title={`Checklist SCHADS${simulated ? ' (mô phỏng)' : ''}: ${bad ? `${bad} mục cần xem` : 'không phát hiện vấn đề'}`}>
        <ul>
          {result.items.map((item) => (
            <li key={item.rule} className="grid grid-cols-[130px_minmax(0,1fr)] items-start gap-3 border-t border-line py-2.5">
              <Badge tone={MARKS[item.status][0]} className="justify-self-start">{MARKS[item.status][1]}</Badge>
              <div>
                {item.label}
                {item.status === 'skip'
                  ? <div className="text-[13px] text-muted">Nhân viên casual</div>
                  : item.issues.map((x) => <div key={x.text} className="text-[13px] text-muted">{x.text}</div>)}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
