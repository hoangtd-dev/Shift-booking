import DocumentsPage from './features/documents/DocumentsPage.jsx';
import { isAdminUser, useSession } from './auth/SessionContext.jsx';
import DashboardPage from './features/dashboard/DashboardPage.jsx';
import Sidebar from './components/layout/Sidebar.jsx';
import Warnings from './components/layout/Warnings.jsx';
import AwardPage from './features/award/AwardPage.jsx';
import OvertimePage from './features/overtime/OvertimePage.jsx';
import OverviewPage from './features/overview/OverviewPage.jsx';
import SettingsPage from './features/settings/SettingsPage.jsx';
import StaffDetailPage from './features/detail/StaffDetailPage.jsx';
import LeavePage from './features/leave/LeavePage.jsx';
import RegionsPage from './features/regions/RegionsPage.jsx';
import SchedulePage from './features/schedule/SchedulePage.jsx';
import SearchPage from './features/search/SearchPage.jsx';
import StaffPage from './features/staff/StaffPage.jsx';
import TravelPage from './features/travel/TravelPage.jsx';
import { DataProvider } from './state/DataContext.jsx';
import { UiProvider, useUi } from './state/UiContext.jsx';

const PAGES = [
  ['overview', 'Overview', OverviewPage, 'overview'],
  ['overtime', 'Overtime flags', OvertimePage, 'overtime'],
  ['travel', 'Travel costs', TravelPage, 'travel'],
  ['documents', 'Document', DocumentsPage, 'documents'],
  ['dashboard', 'Workload', DashboardPage, 'dashboard'],
  ['search', 'Find available staff', SearchPage, 'search'],
  ['schedule', 'Schedule', SchedulePage, 'schedule'],
  ['staff', 'Staff', StaffPage, 'staff'],
  ['leave', 'Leave', LeavePage, 'leave'],
  ['regions', 'Areas', RegionsPage, 'regions'],
  ['award', 'Warnings', AwardPage, 'award'],
];

function Layout({ onLogout }) {
  const { tab, detailName } = useUi();
  const admin = isAdminUser(useSession().role);
  const pages = PAGES.filter(([id]) => admin || !['dashboard', 'overtime', 'travel'].includes(id));
  return (
    <>
      <Sidebar tabs={pages} onLogout={onLogout} />
      <main className="ml-[var(--sidebar)]">
        <div className="mx-auto max-w-7xl p-6 max-[800px]:px-3 max-[800px]:py-3.5">
        <Warnings />
        {/* các trang luôn được giữ để không mất nội dung form khi đổi tab */}
        {pages.map(([id, , Page]) => <section key={id} hidden={tab !== id}><Page active={tab === id} /></section>)}
        <section hidden={tab !== 'settings'}><SettingsPage /></section>
        {tab === 'detail' && <StaffDetailPage key={detailName} />}
        </div>
      </main>
    </>
  );
}

export default function App({ onLogout }) {
  return (
    <DataProvider>
      <UiProvider>
        <Layout onLogout={onLogout} />
      </UiProvider>
    </DataProvider>
  );
}
