import { useState } from 'react';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { verify } from './password.js';

/* Đăng nhập chạy ở client nên chỉ ngăn người dùng thông thường, không phải bảo mật thật. */
const config = __AUTH_CONFIG__;
const KEY = 'session';

export default function AuthGate({ children }) {
  const [unlocked, setUnlocked] = useState(() => !!config && sessionStorage.getItem(KEY) === config.hash);
  const [error, setError] = useState(config ? '' : 'Chưa cấu hình tài khoản: điền file .env rồi chạy lại "npm run dev".');
  const [busy, setBusy] = useState(false);

  const logout = () => {
    sessionStorage.removeItem(KEY);
    setUnlocked(false);
  };
  if (unlocked) return children(logout);

  const submit = async (ev) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const { username, password } = form.elements;
    setBusy(true);
    setError('');
    try {
      if (await verify(config, username.value.trim(), password.value)) {
        sessionStorage.setItem(KEY, config.hash);
        setUnlocked(true);
      } else {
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
          <Button type="submit" variant="primary" disabled={!config || busy}>Đăng nhập</Button>
          {error && <p className="text-bad" role="alert">{error}</p>}
        </form>
      </Card>
    </div>
  );
}
