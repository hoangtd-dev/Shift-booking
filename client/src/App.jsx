import { useSession } from './auth/SessionContext.jsx';
import { Empty } from './components/ui/Card.jsx';
import DocumentsPage from './features/documents/DocumentsPage.jsx';
import PermissionsPage from './features/permissions/PermissionsPage.jsx';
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
  ['search', 'Tìm nhân viên rảnh', SearchPage],
  ['schedule', 'Xem lịch', SchedulePage],
  ['staff', 'Nhân viên', StaffPage],
  ['swap', 'Thay ca', SwapPage],
  ['leave', 'Nghỉ phép', LeavePage],
  ['regions', 'Khu vực', RegionsPage],
  ['award', 'Cảnh báo', AwardPage],
  ['documents', 'Document', DocumentsPage],
  ['permissions', 'Phân quyền', PermissionsPage],
];

function Layout({ onLogout }) {
  const { tab, detailName } = useUi();
  const session = useSession();
  const allowed = (id) => (id === 'permissions' ? session.username === 'admin' : !!session.permissions[id]?.view);
  const pages = PAGES.filter(([id]) => allowed(id));
  const open = [...pages.map(([id]) => id), ...(allowed('data') ? ['data'] : []), ...(allowed('staff') ? ['detail'] : [])];
  // tab hiện tại không được phép (vd vừa bị thu quyền) thì chuyển về tab đầu tiên được xem
  const current = open.includes(tab) ? tab : open[0];
  return (
    <>
      <Header tabs={pages} current={current} showData={allowed('data')} onLogout={onLogout} />
      <main className="mx-auto max-w-7xl p-6 max-[800px]:px-3 max-[800px]:py-3.5">
        <Warnings />
        {/* các trang luôn được giữ để không mất nội dung form khi đổi tab */}
        {!current && <Empty>Tài khoản này chưa được cấp quyền xem tính năng nào.</Empty>}
        {pages.map(([id, , Page]) => <section key={id} hidden={current !== id}><Page active={current === id} /></section>)}
        {allowed('data') && <section hidden={current !== 'data'}><DataPage /></section>}
        {current === 'detail' && <StaffDetailPage key={detailName} />}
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
