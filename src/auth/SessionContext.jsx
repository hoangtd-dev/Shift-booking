import { createContext, useContext } from 'react';

const SessionContext = createContext(null);
export const SessionProvider = SessionContext.Provider;
export const useSession = () => useContext(SessionContext);

/* Quyền cố định. Ai cũng xem được mọi tính năng.
   admin: toàn quyền. staff: thêm / sửa nhưng không xóa; Document chỉ xem;
   không được thêm nhân viên mới hay Approve; được nhập dữ liệu từ file. */
export function useCan(feature) {
  const admin = useSession().username === 'admin';
  return { edit: admin || feature !== 'documents', remove: admin, addStaff: admin, approve: admin };
}
