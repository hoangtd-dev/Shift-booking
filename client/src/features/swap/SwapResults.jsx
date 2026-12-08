import { NameCell } from '../../components/ui/Avatar.jsx';
import Badge, { PendingBadge } from '../../components/ui/Badge.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Collapsible, Warning } from '../../components/ui/Notice.jsx';
import { distanceText, hoursText } from '../../lib/format.js';

export default function SwapResults({ result, shift }) {
  const columns = [
    { header: 'Nhân viên', cell: (c) => <div><NameCell name={c.employee.userName} /><PendingBadge employee={c.employee} /></div> },
    {
      header: 'Giờ đề xuất',
      cell: (c) => (
        <div>
          <strong>{c.start} - {c.end}</strong>
          {c.start !== shift.originalShiftStart.slice(11) && <div className="text-[13px] text-muted">đổi giờ</div>}
          {c.otherTimes > 0 && <div className="text-[13px] text-muted">còn {c.otherTimes} khung khác</div>}
        </div>
      ),
    },
    { header: 'Khoảng cách', cell: (c) => (c.distance ? distanceText(c.distance) : 'Chưa rõ') },
    { header: 'Giờ sau khi nhận (1 / 2 tuần)', cell: (c) => `${hoursText(c.total)} / ${hoursText(c.fortnight)}` },
    {
      header: 'SCHADS',
      cell: (c) => (c.issues.length ? (
        <div>
          <Badge tone="warn">Cần kiểm tra</Badge>
          {c.issues.map((i) => <div key={i.text} className="text-[13px] text-muted">{i.text}</div>)}
        </div>
      ) : <Badge tone="ok">Không phát sinh</Badge>),
    },
  ];
  return (
    <>
      {result.region
        ? <p className="text-[13px] text-muted">Chỉ xét nhân viên có ca trong khu vực: <strong>{result.region}</strong></p>
        : <Warning>Không xác định được khu vực của ca này nên đang xét tất cả nhân viên.</Warning>}
      {result.current.map((c) => (
        <p key={c.employee.userName} className="text-[13px] text-muted">
          Hiện tại: {c.employee.userName} · {c.distance ? distanceText(c.distance) : 'chưa rõ khoảng cách'}
        </p>
      ))}
      <h2 className="my-2.5">{result.candidates.length} người có thể thay</h2>
      {result.candidates.length
        ? <DataTable columns={columns} rows={result.candidates} rowKey={(c) => c.employee.userName} />
        : <Empty>Không tìm được ai phù hợp. Thử bỏ lọc giới tính hoặc nới khung giờ.</Empty>}
      {result.rejected.length > 0 && (
        <Collapsible summary={`Rảnh nhưng sẽ vi phạm SCHADS (${result.rejected.length})`}>
          {result.rejected.map((c) => (
            <li key={c.employee.userName}>{c.employee.userName}: {c.issues.filter((i) => i.level === 'high').map((i) => i.text).join(' ')}</li>
          ))}
        </Collapsible>
      )}
    </>
  );
}
