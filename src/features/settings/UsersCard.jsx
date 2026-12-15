import { useEffect, useState } from 'react';
import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import Button from '../../components/ui/Button.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import Card from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Field, FormRow, Input, Select } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { api } from '../../lib/api.js';

const ROLES = [['admin', 'Admin'], ['staff', 'Staff']];

/* Chỉ superadmin: tạo tài khoản, cấp quyền, đặt lại mật khẩu, xóa. Server lưu username + hash mật khẩu. */
export default function UsersCard() {
  const [users, setUsers] = useState([]);
  const [role, setRole] = useState('staff');
  const status = useMessage();

  const call = async (method, body, done) => {
    try {
      setUsers((await api('/api/users', { method, body })).users);
      status.ok(done);
      return true;
    } catch (e) {
      status.error(e.message);
      return false;
    }
  };
  useEffect(() => { api('/api/users').then((r) => setUsers(r.users), (e) => status.error(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const create = async (ev) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const { username, displayName, password } = form.elements;
    if (await call('POST', { username: username.value, displayName: displayName.value, password: password.value, role }, `Created ${username.value.trim().toLowerCase()}.`)) form.reset();
  };
  const rename = (u) => {
    const displayName = prompt(`Display name for ${u.username}:`, u.displayName);
    if (displayName !== null) call('PUT', { username: u.username, displayName }, `Display name of ${u.username} updated.`);
  };
  const resetPassword = (u) => {
    const password = prompt(`New password for ${u.username} (at least 8 characters):`);
    if (password) call('PUT', { username: u.username, password }, `Password of ${u.username} changed.`);
  };

  const columns = [
    { header: 'Username', cell: (u) => <strong>{u.username}</strong> },
    { header: 'Display name', cell: (u) => u.displayName },
    {
      header: 'Role',
      cell: (u) => <Select aria-label={`Role of ${u.username}`} value={u.role} options={ROLES}
        onChange={(e) => call('PUT', { username: u.username, role: e.target.value }, `${u.username} is now ${e.target.value}.`)} />,
    },
    {
      header: 'Actions',
      cell: (u) => (
        <div className="flex justify-end gap-2">
          <Button onClick={() => rename(u)}>Rename</Button>
          <Button onClick={() => resetPassword(u)}>Reset password</Button>
          <IconButton icon="delete" label={`Delete ${u.username}`} variant="danger" onClick={async () => await confirmDialog({ title: 'Delete user?', message: `Delete ${u.username}? They are signed out immediately.` }) && call('DELETE', { username: u.username }, `Deleted ${u.username}.`)} />
        </div>
      ),
    },
  ];

  return (
    <Card title="Accounts (super admin)">
      <p className="mb-3 text-[13px] text-muted">Only you can create accounts and grant roles. The super admin account (username, password, display name) lives in the server .env. The display name appears in "Updated by".</p>
      <FormRow onSubmit={create} className="mb-4">
        <Field label="Username"><Input name="username" autoComplete="off" required /></Field>
        <Field label="Display name"><Input name="displayName" autoComplete="off" maxLength={50} placeholder="Same as username" /></Field>
        <Field label="Password"><Input name="password" type="password" autoComplete="new-password" minLength={8} required /></Field>
        <Field label="Role"><Select value={role} onChange={(e) => setRole(e.target.value)} options={ROLES} /></Field>
        <Button type="submit" variant="primary">Create account</Button>
      </FormRow>
      {users.length ? <DataTable columns={columns} rows={users} rowKey={(u) => u.username} /> : <p className="text-muted">No accounts yet.</p>}
      <Message message={status.message} />
    </Card>
  );
}
