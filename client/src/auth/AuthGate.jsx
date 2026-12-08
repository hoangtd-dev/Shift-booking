import { useEffect, useState } from 'react';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { api, getToken, setToken } from './api.js';
import { SessionProvider } from './SessionContext.jsx';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(() => !!getToken());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const logout = () => {
    setToken(null);
    setSession(null);
  };

  // Lấy quyền mới nhất khi mở lại trang và khi quay lại cửa sổ
  useEffect(() => {
    const refresh = async () => {
      if (!getToken()) return;
      try {
        setSession(await api('/me'));
      } catch (e) {
        if (e.status === 401) logout();
        setError(e.message);
      }
      setChecking(false);
    };
    refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  if (session) return <SessionProvider value={session}>{children(logout)}</SessionProvider>;
  if (checking) return <p className="p-6 text-muted">Đang tải…</p>;

  const submit = async (ev) => {
    ev.preventDefault();
    const { username, password } = ev.currentTarget.elements;
    setBusy(true);
    setError('');
    try {
      const { token, ...next } = await api('/login', { method: 'POST', body: { username: username.value.trim(), password: password.value } });
      setToken(token);
      setSession(next);
    } catch (e) {
      setError(e.message);
      password.value = '';
    }
    setBusy(false);
  };

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <Card className="w-full max-w-[340px]">
        <form onSubmit={submit} className="flex flex-col gap-3.5">
          <h2>Đăng nhập</h2>
          <Field label="Tên đăng nhập"><Input name="username" autoComplete="username" required /></Field>
          <Field label="Mật khẩu"><Input name="password" type="password" autoComplete="current-password" required /></Field>
          <Button type="submit" variant="primary" disabled={busy}>Đăng nhập</Button>
          {error && <p className="text-bad" role="alert">{error}</p>}
        </form>
      </Card>
    </div>
  );
}
