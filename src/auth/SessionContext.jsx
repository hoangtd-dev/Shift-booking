import { createContext, useContext } from 'react';

const SessionContext = createContext(null);
export const SessionProvider = SessionContext.Provider;
export const useSession = () => useContext(SessionContext);

export const isAdminUser = (role) => role === 'admin' || role === 'superadmin'; // role: superadmin | admin | staff

/* Quyền cố định. Ai cũng xem được mọi tính năng, trừ Dashboard (chỉ admin).
   superadmin: như admin, thêm xuất dữ liệu, nhập file .zip và nhập bằng cách dán.
   admin: toàn quyền, nhưng không nhập file, không xuất. staff: thêm / sửa nhưng không xóa; Document chỉ xem;
   không được thêm nhân viên mới (được Mark done); không nhập file, không xuất. */
export function useCan(feature) {
  const { role } = useSession();
  const admin = isAdminUser(role);
  const sup = role === 'superadmin';
  return {
    view: admin || feature !== 'dashboard', edit: admin || feature !== 'documents', remove: admin, addStaff: admin, approve: true,
    exportData: sup, importFile: sup, pasteImport: sup, manageUsers: sup,
  };
}
