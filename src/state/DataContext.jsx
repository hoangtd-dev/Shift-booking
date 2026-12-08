import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { load, write } from './storage.js';

const DataContext = createContext(null);
export const useData = () => useContext(DataContext);

export function DataProvider({ children }) {
  const [initial] = useState(load);
  const [data, setData] = useState(initial.data);
  const [loadErrors, setLoadErrors] = useState(initial.errors);

  // Lưu rồi cập nhật giao diện; trả về false nếu bộ nhớ đầy
  const commit = useCallback((changes) => {
    try {
      write(changes);
    } catch (e) {
      alert(e.message);
      return false;
    }
    setData((old) => ({ ...old, ...changes }));
    return true;
  }, []);

  const value = useMemo(() => ({ data, commit, loadErrors, setLoadErrors }), [data, commit, loadErrors]);
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
