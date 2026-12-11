import { useState } from 'react';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { api, setToken } from '../lib/api.js';

/* Mật khẩu do superadmin cấp là mật khẩu tạm: phải đổi ngay ở lần đăng nhập đầu, chưa đổi thì chưa vào được app. */
export default function ForcePassword({ session, onDone, onSignOut }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (ev) => {
    ev.preventDefault();
    const { current, next, again } = ev.currentTarget.elements;
    if (next.value !== again.value) return setError('The new passwords do not match.');
    setBusy(true);
    setError('');
    try {
      setToken((await api('/api/password', { method: 'POST', body: { current: current.value, next: next.value } })).token);
      onDone();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <Card className="w-full max-w-[340px]">
        <form onSubmit={submit} className="flex flex-col gap-3.5">
          <h2>Choose a new password</h2>
          <p className="text-[13px] text-muted">Hi {session.displayName}, your password was set by an administrator. Please choose your own before continuing.</p>
          <Field label="Temporary password"><Input name="current" type="password" autoComplete="current-password" required /></Field>
          <Field label="New password (min 8)"><Input name="next" type="password" autoComplete="new-password" minLength={8} required /></Field>
          <Field label="Repeat new password"><Input name="again" type="password" autoComplete="new-password" minLength={8} required /></Field>
          <Button type="submit" variant="primary" disabled={busy}>Change password</Button>
          <Button type="button" onClick={onSignOut}>Sign out</Button>
          {error && <p className="text-bad" role="alert">{error}</p>}
        </form>
      </Card>
    </div>
  );
}
