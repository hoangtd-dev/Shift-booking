import { createContext, useContext } from 'react';

const SessionContext = createContext(null);
export const SessionProvider = SessionContext.Provider;
export const useSession = () => useContext(SessionContext);

export const isAdminUser = (username) => username === 'admin' || username === 'superadmin';

/* Quyền cố định. Ai cũng xem được mọi tính năng, trừ Dashboard (chỉ admin).
   superadmin: như admin, thêm xuất dữ liệu và nhập dữ liệu bằng cách dán.
   admin: toàn quyền, nhưng chỉ nhập từ file, không xuất. staff: thêm / sửa nhưng không xóa; Document chỉ xem;
   không được thêm nhân viên mới hay Approve; chỉ nhập từ file, không xuất. */
export function useCan(feature) {
  const { username } = useSession();
  const admin = isAdminUser(username);
  const sup = username === 'superadmin';
  return {
    view: admin || feature !== 'dashboard', edit: admin || feature !== 'documents', remove: admin, addStaff: admin, approve: admin,
    exportData: sup, pasteImport: sup,
  };
}
