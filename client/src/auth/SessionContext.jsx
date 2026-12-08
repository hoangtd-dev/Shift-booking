import { createContext, useContext } from 'react';

const SessionContext = createContext(null);
export const SessionProvider = SessionContext.Provider;
export const useSession = () => useContext(SessionContext);

// Quyền của tài khoản đang đăng nhập đối với một tính năng: { view, edit }
export function useCan(feature) {
  const { username, permissions } = useSession();
  if (feature === 'permissions') return { view: username === 'admin', edit: username === 'admin' };
  return permissions[feature === 'detail' ? 'staff' : feature] || { view: false, edit: false };
}
