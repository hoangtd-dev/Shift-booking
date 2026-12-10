import { useLayoutEffect, useMemo, useState } from 'react';
import { useSession } from '../../auth/SessionContext.jsx';
import { awardReport } from '../../lib/award.js';
import { cn } from '../../lib/cn.js';
import { formatSync, useSync } from '../../features/settings/useSync.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import Icon from '../ui/Icon.jsx';

const MODE_KEY = 'sidebarCollapsed';

/* Thanh điều hướng cố định bên trái. Hai chế độ: chữ + icon, hoặc chỉ icon (di chuột để xem tên). */
function Item({ icon, label, active, collapsed, badge, onClick, disabled, hint }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-current={active ? 'page' : undefined} aria-label={collapsed ? label : undefined}
      className={cn('group relative flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left font-medium disabled:opacity-60',
        collapsed && 'justify-center px-0',
        active ? 'bg-brand text-white' : 'text-muted hover:bg-surface-3 hover:text-ink')}>
      <Icon name={icon} />
      {!collapsed && <span className="flex-1 truncate">{label}</span>}
      {badge > 0 && (collapsed
        ? <span className="absolute right-1 top-1 min-w-4 rounded-full bg-bad px-1 text-center text-[10px] font-bold leading-4 text-white">{badge}</span>
        : <span className="inline-block min-w-4.5 rounded-full bg-bad px-1 text-center text-[11px] font-bold text-white">{badge}</span>)}
      {collapsed && (
        <span role="tooltip" className="pointer-events-none absolute left-full z-30 ml-2 hidden whitespace-nowrap rounded-md bg-ink px-2.5 py-1 text-xs font-medium text-bg group-hover:block group-focus-visible:block">
          {label}{hint && <span className="block font-normal opacity-80">{hint}</span>}
        </span>
      )}
    </button>
  );
}

export default function Sidebar({ tabs, onLogout }) {
  const { username } = useSession();
  const { data } = useData();
  const { tab, setTab, week, lastSync } = useUi();
  const { sync, syncing, error } = useSync();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(MODE_KEY) !== '0');
  useLayoutEffect(() => { document.documentElement.style.setProperty('--sidebar', collapsed ? '4rem' : '15rem'); }, [collapsed]);
  const warnings = useMemo(() => awardReport(data, week).filter((r) => r.issues.length).length, [data, week]);
  const current = tab === 'detail' ? 'staff' : tab;
  const toggle = () => setCollapsed((old) => { localStorage.setItem(MODE_KEY, old ? '0' : '1'); return !old; });
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');
  const toggleTheme = () => {
    const next = !dark;
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    localStorage.setItem('theme', next ? 'dark' : 'light');
    setDark(next);
  };
  const syncHint = error || `Last sync: ${formatSync(lastSync)}`;

  return (
    <aside className={cn('fixed inset-y-0 left-0 z-20 flex flex-col border-r border-line bg-surface py-3', collapsed ? 'w-16 px-2' : 'w-60 px-3')}>
      <div className={cn('mb-3 flex items-center', collapsed ? 'justify-center' : 'justify-between px-2')}>
        {!collapsed && <h1 className="truncate text-base font-bold">Roster management</h1>}
        <button type="button" onClick={toggle} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-3 hover:text-ink">
          <Icon name={collapsed ? 'expand' : 'collapse'} className="size-4" />
        </button>
      </div>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-0.5">
        {tabs.map(([id, label, , icon]) => (
          <Item key={id} icon={icon} label={label} collapsed={collapsed} active={current === id}
            badge={id === 'award' ? warnings : 0} onClick={() => setTab(id)} />
        ))}
      </nav>
      <div className="flex flex-col gap-0.5 border-t border-line pt-2">
        <Item icon="sync" label={syncing ? 'Syncing…' : 'Sync'} collapsed={collapsed} disabled={syncing} hint={syncHint} onClick={sync} />
        {!collapsed && <p className={cn('px-3 pb-1 text-[11.5px]', error ? 'text-bad' : 'text-muted')} role="status">{syncHint}</p>}
        <Item icon={dark ? 'sun' : 'moon'} label={dark ? 'Light mode' : 'Dark mode'} collapsed={collapsed} onClick={toggleTheme} />
        <Item icon="settings" label="Settings" collapsed={collapsed} active={current === 'settings'} onClick={() => setTab('settings')} />
        <Item icon="logout" label={`Sign out (${username})`} collapsed={collapsed} onClick={onLogout} />
      </div>
    </aside>
  );
}
