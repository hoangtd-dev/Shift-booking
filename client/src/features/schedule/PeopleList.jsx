import Avatar from '../../components/ui/Avatar.jsx';
import { PendingBadge } from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Field.jsx';
import { cn } from '../../lib/cn.js';
import { normName } from '../../lib/names.js';
import { useData } from '../../state/DataContext.jsx';

export default function PeopleList({ names, selected, onSelect, term, onTerm }) {
  const { data } = useData();
  const shown = ['', ...names.filter((n) => normName(n).includes(normName(term)))];
  return (
    <Card className="sticky top-20 p-3! max-[800px]:static">
      <Input type="search" aria-label="Tìm nhân viên" className="mb-2.5 w-full" value={term} onChange={(e) => onTerm(e.target.value)} />
      <div className="flex max-h-[calc(100vh-190px)] flex-col gap-0.5 overflow-auto max-[800px]:flex-row">
        {shown.map((name) => (
          <button key={name} type="button" onClick={() => onSelect(name)}
            className={cn('flex flex-none items-center gap-2.5 rounded-[10px] border px-2.5 py-1.5 text-left font-medium max-[800px]:whitespace-nowrap',
              selected === name ? 'border-brand/45 bg-brand/15 text-brand-text' : 'border-transparent hover:bg-surface-2')}>
            {name ? <Avatar name={name} /> : <Avatar name="" text="∗" color="#64748b" />}
            <span>{name || 'Tất cả nhân viên'}</span>
            <PendingBadge employee={data.employees.find((e) => e.userName === name)} />
          </button>
        ))}
      </div>
    </Card>
  );
}
