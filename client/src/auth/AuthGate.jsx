import { useState } from 'react';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { configured, currentSession, login, logout } from './accounts.js';
import { SessionProvider } from './SessionContext.jsx';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(currentSession);
  const [error, setError] = useState(configured ? '' : 'No account configured: fill in the .env file, then run "npm run dev" again.');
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
        setError('Wrong username or password.');
        password.value = '';
        password.focus();
      }
    } catch {
      setError('This browser cannot sign in at this address (https or localhost required).');
    }
    setBusy(false);
  };

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <Card className="w-full max-w-[340px]">
        <form onSubmit={submit} className="flex flex-col gap-3.5">
          <h2>Sign in</h2>
          <Field label="Username"><Input name="username" autoComplete="username" required /></Field>
          <Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field>
          <Button type="submit" variant="primary" disabled={!configured || busy}>Sign in</Button>
          {error && <p className="text-bad" role="alert">{error}</p>}
        </form>
      </Card>
    </div>
  );
}
