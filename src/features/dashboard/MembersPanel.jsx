import { useState } from 'react';
import DaysOff from './DaysOff.jsx';
import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import Button from '../../components/ui/Button.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import { Field, FormRow, Input } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { normName } from '../../lib/names.js';
import { useData } from '../../state/DataContext.jsx';

// Danh sách riêng của dashboard, không liên quan tới tab Staff
export default function MembersPanel() {
  const { data, commit } = useData();
  const [name, setName] = useState('');
  const status = useMessage();

  const add = (ev) => {
    ev.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    if (data.teamMembers.some((m) => normName(m.name) === normName(clean))) return status.error(`${clean} is already in the team.`);
    if (commit({ teamMembers: [...data.teamMembers, { id: `member-${Date.now()}`, name: clean }] })) {
      setName('');
      status.clear();
    }
  };
  const remove = async (member) => {
    if (!await confirmDialog({ title: 'Remove team member?', message: `Remove ${member.name}? Their email entries are deleted too.`, confirmLabel: 'Remove' })) return;
    commit({
      teamMembers: data.teamMembers.filter((m) => m.id !== member.id),
      emailLogs: data.emailLogs.filter((l) => l.memberId !== member.id),
    });
  };

  return (
    <>
      <FormRow onSubmit={add}>
        <Field label="Name"><Input required value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Button type="submit" variant="primary">Add member</Button>
        <Message message={status.message} />
      </FormRow>
      <ul className="mt-3">
        {data.teamMembers.map((m) => (
          <li key={m.id} className="border-t border-line py-2">
            <div className="flex items-center justify-between">
              <strong>{m.name}</strong>
              <IconButton icon="delete" label={`Delete ${m.name || "member"}`} variant="danger" onClick={() => remove(m)} />
            </div>
            <DaysOff member={m} />
          </li>
        ))}
      </ul>
    </>
  );
}
