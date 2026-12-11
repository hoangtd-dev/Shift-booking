import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Field, FormRow, Input } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { api, setToken } from '../../lib/api.js';

/* Người dùng tự đổi mật khẩu. Server cấp token mới, phiên ở các nơi khác bị đăng xuất. */
export default function PasswordCard() {
  const status = useMessage();
  const [busy, setBusy] = useState(false);

  const submit = async (ev) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const { current, next, again } = form.elements;
    if (next.value !== again.value) return status.error('The new passwords do not match.');
    setBusy(true);
    try {
      setToken((await api('/api/password', { method: 'POST', body: { current: current.value, next: next.value } })).token);
      status.ok('Password changed. Other devices need to sign in again.');
      form.reset();
    } catch (e) {
      status.error(e.message);
    }
    setBusy(false);
  };

  return (
    <Card title="Change password">
      <FormRow onSubmit={submit}>
        <Field label="Current password"><Input name="current" type="password" autoComplete="current-password" required /></Field>
        <Field label="New password (min 8)"><Input name="next" type="password" autoComplete="new-password" minLength={8} required /></Field>
        <Field label="Repeat new password"><Input name="again" type="password" autoComplete="new-password" minLength={8} required /></Field>
        <Button type="submit" variant="primary" disabled={busy}>Change password</Button>
      </FormRow>
      <Message message={status.message} />
    </Card>
  );
}
