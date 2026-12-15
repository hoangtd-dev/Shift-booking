import { useState } from 'react';
import { confirmDialog } from '../../components/ui/confirmDialog.jsx';
import Badge from '../../components/ui/Badge.jsx';
import LeaveLinks from './LeaveLinks.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Input } from '../../components/ui/Field.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import { fmtDate, updatedLabel } from '../../lib/format.js';
import { TASKS, emailsOf, leaveKey, pointsOf, taskCount } from '../../lib/workload.js';
import { useData } from '../../state/DataContext.jsx';

export default function LogTable({ logs, counted }) {
  const { data, commit } = useData();
  const [draft, setDraft] = useState(null);
  if (!logs.length) return <Empty>No emails recorded in this period.</Empty>;

  const names = new Map(data.teamMembers.map((m) => [m.id, m.name]));
  const editing = (l) => draft?.id === l.id;
  const save = () => {
    const clean = { ...draft, ...Object.fromEntries(TASKS.map((t) => [t.id, Math.max(0, Math.floor(Number(draft[t.id]) || 0))])) };
    if (commit({ emailLogs: data.emailLogs.map((l) => (l.id === clean.id ? clean : l)) })) setDraft(null);
  };
  const remove = async (log) => {
    if (await confirmDialog({ title: 'Delete entry?', message: `Delete the entry of ${names.get(log.memberId)} on ${fmtDate(log.date)}?` })) {
      commit({ emailLogs: data.emailLogs.filter((l) => l.id !== log.id) });
    }
  };

  const columns = [
    { header: 'Date', cell: (l) => (
      <>
        {fmtDate(l.date)}
        {!counted.has(l) && <Badge className="ml-1.5">Not counted</Badge>}
      </>
    ) },
    { header: 'Who', cell: (l) => <strong>{names.get(l.memberId) || '—'}</strong> },
    ...TASKS.filter((t) => t.id !== 'leave').map((t) => ({
      header: t.label,
      cell: (l) => (editing(l)
        ? <Input type="number" min="0" aria-label={t.label} className="w-20" value={draft[t.id]} onChange={(e) => setDraft({ ...draft, [t.id]: e.target.value })} />
        : l[t.id]),
    })),
    {
      header: 'Leave',
      cell: (l) => (editing(l)
        ? <LeaveLinks value={draft} entryId={l.id} onChange={(leave) => setDraft({ ...draft, ...leave })} />
        : (
          <div>
            {taskCount(l, 'leave')}
            {(l.leaveLinks || []).map((h) => (
              <div key={leaveKey(h)} className="text-[13px] text-muted">{h.name} · {fmtDate(h.startDate)}</div>
            ))}
          </div>
        )),
    },
    { header: 'Emails', cell: emailsOf },
    { header: 'Updated by', cell: (l) => updatedLabel(l) },
    { header: 'Points', cell: pointsOf },
    {
      header: 'Actions',
      cell: (l) => (
        <div className="flex justify-end gap-2">
          {editing(l) ? (
            <>
              <IconButton icon="save" label="Save" variant="success" onClick={save} />
              <IconButton icon="cancel" label="Cancel" onClick={() => setDraft(null)} />
            </>
          ) : <IconButton icon="edit" label="Edit entry" onClick={() => setDraft({ ...l })} />}
          <IconButton icon="delete" label="Delete" variant="danger" onClick={() => remove(l)} />
        </div>
      ),
    },
  ];
  const rows = [...logs].sort((a, b) => b.date.localeCompare(a.date) || (names.get(a.memberId) || '').localeCompare(names.get(b.memberId) || ''));
  return <DataTable columns={columns} rows={rows} rowKey={(l) => l.id} />;
}
