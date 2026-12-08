import { useState } from 'react';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { configured, currentSession, login, logout } from './accounts.js';
import { SessionProvider } from './SessionContext.jsx';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(currentSession);
  const [error, setError] = useState(configured ? '' : 'Chưa cấu hình tài khoản: điền file .env rồi chạy lại "npm run dev".');
  const [busy, setBusy] = useState(false);

  const signOut = () => {
    logout();
    setSession(null);
  };
  if (session) return <SessionProvider value={session}>{children(signOut)}</SessionProvider>;

  const submit = async (ev) => {
    ev.preventDefault();
    const { username, password } = ev.currentTarget.elements;
    setBusy(true);
    setError('');
    try {
      const next = await login(username.value.trim(), password.value);
      if (next) setSession(next);
      else {
        setError('Sai tên đăng nhập hoặc mật khẩu.');
        password.value = '';
        password.focus();
      }
    } catch {
      setError('Trình duyệt không hỗ trợ đăng nhập ở địa chỉ này (cần https hoặc localhost).');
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
          <Button type="submit" variant="primary" disabled={!configured || busy}>Đăng nhập</Button>
          {error && <p className="text-bad" role="alert">{error}</p>}
        </form>
      </Card>
    </div>
  );
}
