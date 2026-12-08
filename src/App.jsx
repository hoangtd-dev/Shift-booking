import DocumentsPage from './features/documents/DocumentsPage.jsx';
import Header from './components/layout/Header.jsx';
import Warnings from './components/layout/Warnings.jsx';
import AwardPage from './features/award/AwardPage.jsx';
import DataPage from './features/data/DataPage.jsx';
import StaffDetailPage from './features/detail/StaffDetailPage.jsx';
import LeavePage from './features/leave/LeavePage.jsx';
import RegionsPage from './features/regions/RegionsPage.jsx';
import SchedulePage from './features/schedule/SchedulePage.jsx';
import SearchPage from './features/search/SearchPage.jsx';
import StaffPage from './features/staff/StaffPage.jsx';
import SwapPage from './features/swap/SwapPage.jsx';
import { DataProvider } from './state/DataContext.jsx';
import { UiProvider, useUi } from './state/UiContext.jsx';

const PAGES = [
  ['documents', 'Document', DocumentsPage],
  ['search', 'Tìm nhân viên rảnh', SearchPage],
  ['schedule', 'Xem lịch', SchedulePage],
  ['staff', 'Nhân viên', StaffPage],
  ['swap', 'Thay ca', SwapPage],
  ['leave', 'Nghỉ phép', LeavePage],
  ['regions', 'Khu vực', RegionsPage],
  ['award', 'Cảnh báo', AwardPage],
];

function Layout({ onLogout }) {
  const { tab, detailName } = useUi();
  return (
    <>
      <Header tabs={PAGES} onLogout={onLogout} />
      <main className="mx-auto max-w-7xl p-6 max-[800px]:px-3 max-[800px]:py-3.5">
        <Warnings />
        {/* các trang luôn được giữ để không mất nội dung form khi đổi tab */}
        {PAGES.map(([id, , Page]) => <section key={id} hidden={tab !== id}><Page active={tab === id} /></section>)}
        <section hidden={tab !== 'data'}><DataPage /></section>
        {tab === 'detail' && <StaffDetailPage key={detailName} />}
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
