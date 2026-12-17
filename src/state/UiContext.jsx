import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { isAdminUser, useSession } from '../auth/SessionContext.jsx';
import { mondayOf } from '../lib/dates.js';
import { todayDate } from '../lib/format.js';
import { useData } from './DataContext.jsx';

/* State dùng chung giữa các trang: tab, tuần đang chọn, form tìm kiếm.
   Trạng thái này nằm trên địa chỉ trình duyệt nên chia sẻ link và nút Back đều chạy:
     /overview?week=2026-12-14        /staff/Nguyen%20An        /search?day=0&start=09:00&hours=2&lang=Vietnamese */
const UiContext = createContext(null);
export const useUi = () => useContext(UiContext);

const EMPTY_SEARCH = { days: [], start: '', hours: '', gender: '', area: '', languages: [], swap: false,
  name: '', type: '', clientType: '', serviceType: '', performance: '', pending: '', source: '' }; // hàng cuối: bộ lọc nhân viên như ở trang Staff
const STAFF_KEYS = ['name', 'type', 'clientType', 'serviceType', 'performance', 'pending', 'source'];
const SLUGS = { dashboard: 'workload' }; // tab -> đường dẫn (mặc định giống id)
const TABS = ['overview', 'documents', 'dashboard', 'search', 'schedule', 'staff', 'leave', 'regions', 'award', 'overtime', 'travel', 'settings'];
const tabOf = (slug) => TABS.find((t) => (SLUGS[t] || t) === slug);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// địa chỉ -> state
function parse(url, home, admin) {
  const [, first = '', second = ''] = url.pathname.split('/');
  const q = url.searchParams;
  let tab = tabOf(first) || home;
  let detailName = '';
  if (first === 'staff' && second) { tab = 'detail'; detailName = decodeURIComponent(second); }
  if (['dashboard', 'overtime', 'travel'].includes(tab) && !admin) tab = home;
  const search = {
    ...EMPTY_SEARCH,
    days: q.getAll('day').map(Number).filter((n) => n >= 0 && n <= 6),
    start: q.get('start') || '', hours: q.get('hours') || '', gender: q.get('gender') || '', area: q.get('area') || '',
    languages: q.getAll('lang'), swap: q.get('swap') === '1',
    ...Object.fromEntries(STAFF_KEYS.map((k) => [k, q.get(k) || ''])),
  };
  const detailSection = (tab === 'detail' && q.get('section')) || 'overview';
  const searched = tab === 'search' && JSON.stringify(search) !== JSON.stringify(EMPTY_SEARCH); // link có điều kiện thì chạy luôn
  return { tab, detailName, detailSection, weekDate: DATE.test(q.get('week') || '') ? q.get('week') : todayDate(), search, searched };
}

// state -> địa chỉ
function build({ tab, detailName, detailSection, weekDate, search }) {
  const q = new URLSearchParams();
  if (weekDate !== todayDate()) q.set('week', weekDate);
  if (tab === 'detail' && detailSection !== 'overview') q.set('section', detailSection);
  if (tab === 'search') {
    search.days.forEach((d) => q.append('day', d));
    for (const k of ['start', 'hours', 'gender', 'area', ...STAFF_KEYS]) if (search[k]) q.set(k, search[k]);
    search.languages.forEach((l) => q.append('lang', l));
    if (search.swap) q.set('swap', '1');
  }
  const path = tab === 'detail' ? `/staff/${encodeURIComponent(detailName)}` : `/${SLUGS[tab] || tab}`;
  return path + (q.size ? `?${q}` : '');
}

export function UiProvider({ children }) {
  const { data } = useData();
  const admin = isAdminUser(useSession().role);
  // Trang mở đầu: mọi role vào Overview; chưa có dữ liệu thì vào Settings
  const home = data.employees.length ? 'overview' : 'settings';
  const [state, setState] = useState(() => parse(new URL(window.location.href), home, admin));
  const { tab, detailName, detailSection, weekDate, search, searched } = state;
  const patch = (changes) => setState((old) => ({ ...old, ...changes }));
  const week = mondayOf(weekDate);

  // state -> địa chỉ: đổi trang thì thêm một mục lịch sử (Back quay lại), đổi tuần / điều kiện tìm thì chỉ thay mục hiện tại
  const last = useRef({ tab, detailName });
  useEffect(() => {
    const url = build(state);
    if (url !== window.location.pathname + window.location.search) {
      const page = last.current.tab !== tab || last.current.detailName !== detailName;
      window.history[page ? 'pushState' : 'replaceState'](null, '', url);
    }
    last.current = { tab, detailName };
  }, [state, tab, detailName]);

  // Back / Forward
  useEffect(() => {
    const onPop = () => setState(parse(new URL(window.location.href), home, admin));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [home, admin]);

  const value = {
    tab,
    setTab: (next) => patch({ tab: next }),
    week,
    weekDate,
    pickWeek: (date) => { if (date) patch({ weekDate: date }); },
    detailName,
    detailSection,
    setDetailSection: (id) => patch({ detailSection: id }),
    openDetail: (employee, section = 'overview') => {
      patch({ detailName: employee.userName, detailSection: section, tab: 'detail' });
      window.scrollTo(0, 0);
    },
    search,
    searched,
    // xoá mọi điều kiện và kết quả, tuần cần tìm quay về hôm nay
    resetSearch: () => patch({ search: EMPTY_SEARCH, searched: false, weekDate: todayDate() }),
    setSearched: (on) => patch({ searched: on }),
    // đổi điều kiện thì ẩn kết quả cũ để tránh đọc nhầm
    changeSearch: (changes) => setState((old) => ({ ...old, search: { ...old.search, ...changes }, searched: false })),
  };
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}
