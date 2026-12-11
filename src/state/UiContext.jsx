import { createContext, useContext, useState } from 'react';
import { mondayOf } from '../lib/dates.js';
import { todayDate } from '../lib/format.js';
import { useSession } from '../auth/SessionContext.jsx';
import { useData } from './DataContext.jsx';

/* State dùng chung giữa các trang: tab, tuần đang chọn, form tìm kiếm. */
const UiContext = createContext(null);
export const useUi = () => useContext(UiContext);

const EMPTY_SEARCH = { days: [], start: '', hours: '', gender: '', area: '', languages: [], swap: false };

export function UiProvider({ children }) {
  const { data } = useData();
  const { role } = useSession();
  // Trang mở đầu: admin / superadmin vào Dashboard, staff vào Find available staff; chưa có dữ liệu thì vào Settings
  const [tab, setTab] = useState(() => (!data.employees.length ? 'settings' : role === 'staff' ? 'search' : 'dashboard'));
  const [weekDate, setWeekDate] = useState(todayDate); // ngày đang chọn; mặc định hôm nay
  const week = mondayOf(weekDate);
  const [detailName, setDetailName] = useState('');
  const [search, setSearch] = useState(EMPTY_SEARCH);
  const [searched, setSearched] = useState(false);

  const value = {
    tab,
    setTab,
    week,
    weekDate,
    pickWeek: (date) => { if (date) setWeekDate(date); },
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
