import { createContext, useContext, useState } from 'react';
import { mondayOf } from '../lib/dates.js';
import { todayDate } from '../lib/format.js';
import { useSession } from '../auth/SessionContext.jsx';
import { useData } from './DataContext.jsx';

/* State dùng chung giữa các trang: tab, tuần đang chọn, form tìm kiếm. */
const UiContext = createContext(null);
export const useUi = () => useContext(UiContext);

const EMPTY_SEARCH = { days: [], start: '', hours: '', gender: '', area: '' };

const LAST_SYNC = 'lastSync';

export function UiProvider({ children }) {
  const { data } = useData();
  const { username } = useSession();
  // Trang mở đầu: admin / superadmin vào Dashboard, staff vào Find available staff; chưa có dữ liệu thì vào Settings
  const [tab, setTab] = useState(() => (!data.employees.length ? 'settings' : username === 'staff' ? 'search' : 'dashboard'));
  const [lastSync, setLastSyncState] = useState(() => localStorage.getItem(LAST_SYNC) || '');
  const [week, setWeek] = useState(() => mondayOf(todayDate()));
  const [needSync, setNeedSync] = useState(false); // Sync được bấm khi chưa chọn file
  const [detailName, setDetailName] = useState('');
  const [search, setSearch] = useState(EMPTY_SEARCH);
  const [searched, setSearched] = useState(false);

  const value = {
    tab,
    setTab,
    lastSync,
    setLastSync: (iso) => { localStorage.setItem(LAST_SYNC, iso); setLastSyncState(iso); },
    needSync,
    setNeedSync,
    week,
    pickWeek: (date) => { if (date) setWeek(mondayOf(date)); },
    detailName,
    openDetail: (employee) => {
      setDetailName(employee.userName);
      setTab('detail');
      window.scrollTo(0, 0);
    },
    search,
    searched,
    setSearched,
    // đổi điều kiện thì ẩn kết quả cũ để tránh đọc nhầm
    changeSearch: (changes) => {
      setSearch((old) => ({ ...old, ...changes }));
      setSearched(false);
    },
  };
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}
