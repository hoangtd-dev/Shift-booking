import Avatar from '../../components/ui/Avatar.jsx';
import Card, { CardGrid, Empty } from '../../components/ui/Card.jsx';
import { WeekInput } from '../../components/ui/Field.jsx';
import { Toolbar } from '../../components/ui/Notice.jsx';
import { awardReport } from '../../lib/award.js';
import { cn } from '../../lib/cn.js';
import { hoursText } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';

const high = (r) => r.issues.filter((i) => i.level === 'high').length;

export default function AwardPage() {
  const { data } = useData();
  const { week, pickWeek } = useUi();
  const results = awardReport(data, week).filter((r) => r.issues.length)
    .sort((a, b) => high(b) - high(a) || b.issues.length - a.issues.length);
  return (
    <>
      <Toolbar>
        <div className="max-w-3xl">
          <h2>SCHADS warnings</h2>
          <p className="text-[13px] text-muted">
            A preliminary check of the weekly roster, not legal advice. Sleepovers, 24-hour care, individual agreements and 2 - 4 week cycles are not considered.{' '}
            <a className="text-brand-text underline" href="https://awards.fairwork.gov.au/MA000100.html" target="_blank" rel="noreferrer">View Award MA000100</a>
          </p>
        </div>
        <WeekInput week={week} onPick={pickWeek} />
      </Toolbar>
      {results.length ? (
        <CardGrid>
          {results.map((r) => (
            <Card key={r.employee.userName}>
              <div className="mb-2.5 flex items-center gap-3">
                <Avatar name={r.employee.userName} />
                <div>
                  <strong className="text-[15px]">{r.employee.userName}</strong>
                  <div className="text-[13px] text-muted">{hoursText(r.total)}/week · {hoursText(r.fortnight)}/fortnight · {r.broken} broken shift day(s)</div>
                </div>
              </div>
              <ul>
                {r.issues.map((i) => (
                  <li key={i.text} className="relative border-t border-line py-2 pl-3.5 text-[13px]">
                    <span className={cn('absolute left-0 top-3.5 size-1.5 rounded-full', i.level === 'high' ? 'bg-bad' : 'bg-warn')} />
                    {i.text}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </CardGrid>
      ) : <Empty>No issues found this week.</Empty>}
    </>
  );
}
