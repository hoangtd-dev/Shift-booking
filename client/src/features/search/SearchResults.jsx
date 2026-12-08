import { CardGrid, Empty } from '../../components/ui/Card.jsx';
import { Collapsible, Warning } from '../../components/ui/Notice.jsx';
import { projectWeek, withoutLeave } from '../../lib/recurrence.js';
import { titleCase } from '../../lib/format.js';
import { geo, sydneySuburb } from '../../lib/sydney.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import PersonCard from './PersonCard.jsx';
import { searchStaff } from './searchStaff.js';

export default function SearchResults({ end }) {
  const { data } = useData();
  const { search, week } = useUi();
  const { days, start, gender } = search;
  if (!end) return null;
  if (!data.employees.length) return <Empty>Chưa có danh sách nhân viên. Thêm ở tab "Nhân viên" hoặc nút "Dữ liệu".</Empty>;
  if (!days.length) return <Warning>Hãy chọn ít nhất một thứ.</Warning>;

  const area = search.area.trim();
  const found = area ? sydneySuburb(area) : null;
  const target = found ? geo(`${found[0]} NSW ${found[1]}`) : null;
  const view = { ...data, shifts: withoutLeave(data, projectWeek(data.shifts, week)) };
  const { results, onLeave } = searchStaff(view, { week, days, start, end, gender, target });

  return (
    <>
      {area && !target && <Warning>Không có suburb Sydney nào khớp "{area}", danh sách chưa xếp theo khoảng cách.</Warning>}
      <h2>{results.length} nhân viên rảnh</h2>
      <p className="mb-3 text-[13px] text-muted">
        {start} - {end}{end <= start && ' (qua đêm)'}{target && ` · xếp từ gần đến xa ${titleCase(target.name)}`}
      </p>
      <CardGrid>
        {results.map((r) => <PersonCard key={r.employee.userName} result={r} days={days} showDistance={!!target} />)}
      </CardGrid>
      {onLeave.length > 0 && (
        <Collapsible summary={`Đang nghỉ phép (${onLeave.length})`}>
          {onLeave.map(([e, list]) => <li key={e.userName}>{e.userName}: {list.join(', ')}</li>)}
        </Collapsible>
      )}
    </>
  );
}
