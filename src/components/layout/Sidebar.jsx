import { useLayoutEffect, useMemo, useState } from 'react';
import { useSession } from '../../auth/SessionContext.jsx';
import { awardReport } from '../../lib/award.js';
import { cn } from '../../lib/cn.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import Icon from '../ui/Icon.jsx';
import IssueBadges from '../ui/IssueBadges.jsx';


/* Thanh điều hướng cố định bên trái. Hai chế độ: chữ + icon, hoặc chỉ icon (di chuột để xem tên). */
function Item({ icon, label, active, collapsed, badge, onClick, disabled, hint }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-current={active ? 'page' : undefined} aria-label={collapsed ? label : undefined}
      className={cn('group relative flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left font-medium disabled:opacity-60',
        collapsed && 'justify-center px-0',
        active ? 'bg-brand text-white' : 'text-muted hover:bg-surface-3 hover:text-ink')}>
      <Icon name={icon} />
      {!collapsed && <span className="flex-1 truncate">{label}</span>}
      {badge && <IssueBadges {...badge} unit="staff" className={collapsed ? 'absolute -top-0.5 right-0 flex-col gap-0.5' : ''} />}
      {collapsed && (
        <span role="tooltip" className="pointer-events-none absolute left-full z-30 ml-2 hidden whitespace-nowrap rounded-md bg-ink px-2.5 py-1 text-xs font-medium text-bg group-hover:block group-focus-visible:block">
          {label}{hint && <span className="block font-normal opacity-80">{hint}</span>}
        </span>
      )}
    </button>
  );
}

export default function Sidebar({ tabs, onLogout }) {
  const { displayName } = useSession();
  const { data, settings, savePrefs, sync, syncing, syncError: error, lastSync } = useData();
  const { tab, setTab, week } = useUi();
  const [collapsed, setCollapsed] = useState(() => settings.prefs.sidebarCollapsed ?? true);
  useLayoutEffect(() => { document.documentElement.style.setProperty('--sidebar', collapsed ? '4rem' : '15rem'); }, [collapsed]);
  // đếm theo người: có ít nhất 1 breach thì tính đỏ, chỉ có check thì tính vàng
  const warnings = useMemo(() => {
    const people = awardReport(data, week).filter((r) => r.issues.length);
    const breach = people.filter((r) => r.issues.some((i) => i.level === 'high')).length;
    return { breach, check: people.length - breach };
  }, [data, week]);
  const current = tab === 'detail' ? 'staff' : tab;
  const toggle = () => setCollapsed((old) => { savePrefs({ sidebarCollapsed: !old }); return !old; });
  const [dark, setDark] = useState(() => settings.prefs.theme === 'dark');
  const toggleTheme = () => {
    const next = !dark;
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    savePrefs({ theme: next ? 'dark' : 'light' });
    setDark(next);
  };
  const formatSync = (iso) => (iso ? new Date(iso).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' }) : 'Never');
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
            badge={id === 'award' ? warnings : null} onClick={() => setTab(id)} />
        ))}
      </nav>
      <div className="flex flex-col gap-0.5 border-t border-line pt-2">
        <Item icon="sync" label={syncing ? 'Syncing…' : 'Sync'} collapsed={collapsed} disabled={syncing} hint={syncHint} onClick={sync} />
        {!collapsed && <p className={cn('px-3 pb-1 text-[11.5px]', error ? 'text-bad' : 'text-muted')} role="status">{syncHint}</p>}
        <Item icon={dark ? 'sun' : 'moon'} label={dark ? 'Light mode' : 'Dark mode'} collapsed={collapsed} onClick={toggleTheme} />
        <Item icon="settings" label="Settings" collapsed={collapsed} active={current === 'settings'} onClick={() => setTab('settings')} />
        <Item icon="logout" label={`Sign out (${displayName})`} collapsed={collapsed} onClick={onLogout} />
      </div>
    </aside>
  );
}
