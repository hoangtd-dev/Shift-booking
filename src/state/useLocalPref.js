import { useCallback, useState } from 'react';
import { useSession } from '../auth/SessionContext.jsx';

/* Tuỳ chọn chỉ lưu ở trình duyệt này, riêng từng tài khoản (không đồng bộ lên server). */
export function useLocalPref(name, fallback) {
  const { username } = useSession();
  const key = `roster:${username}:pref:${name}`;
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  });
  const set = useCallback((next) => {
    setValue(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* đầy bộ nhớ: bỏ qua, vẫn dùng được trong phiên */ }
  }, [key]);
  return [value, set];
}
