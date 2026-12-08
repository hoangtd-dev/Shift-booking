import { useMemo } from 'react';
import { useSession } from '../../auth/SessionContext.jsx';
import { awardReport } from '../../lib/award.js';
import { cn } from '../../lib/cn.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import Button from '../ui/Button.jsx';

export default function Header({ tabs, current: active, showData, onLogout }) {
  const { data } = useData();
  const { setTab, week } = useUi();
  const { username } = useSession();
  const warnings = useMemo(() => awardReport(data, week).filter((r) => r.issues.length).length, [data, week]);
  const current = active === 'detail' ? 'staff' : active;

  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-bg/80 px-6 py-3 backdrop-blur-md max-[800px]:static max-[800px]:px-3">
      <h1 className="flex items-center gap-2.5 text-base font-bold">
        <span className="size-6.5 rounded-lg bg-linear-135 from-[#9d8bff] to-[#5b46f0] shadow-lg shadow-brand/50" />
        Quản lý lịch làm việc
      </h1>
      <nav className="flex gap-0.5 rounded-xl border border-line bg-surface p-1 max-[800px]:w-full max-[800px]:overflow-x-auto">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} aria-current={current === id ? 'page' : undefined}
            className={cn('min-h-8.5 flex-[1_0_auto] rounded-lg px-2.5 font-medium',
              current === id ? 'bg-surface-3 ring-1 ring-line-strong' : 'text-muted hover:bg-surface-2 hover:text-ink')}>
            {label}
            {id === 'award' && warnings > 0 && <span className="ml-1.5 inline-block min-w-4.5 rounded-full bg-bad px-1 text-[11px] font-bold text-bg">{warnings}</span>}
          </button>
        ))}
      </nav>
      <div className="flex gap-2">
        {showData && <Button size="sm" variant={current === 'data' ? 'default' : 'ghost'} onClick={() => setTab('data')}>Dữ liệu</Button>}
        <Button size="sm" variant="ghost" onClick={onLogout}>Đăng xuất ({username})</Button>
      </div>
    </header>
  );
}
