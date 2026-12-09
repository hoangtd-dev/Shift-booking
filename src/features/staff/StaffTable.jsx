import { matchesFilters } from './StaffFilters.jsx';
import { useCan } from '../../auth/SessionContext.jsx';
import { useState } from 'react';
import Badge, { PendingBadge } from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Select } from '../../components/ui/Field.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import ToggleGroup from '../../components/ui/ToggleGroup.jsx';
import { awardReport } from '../../lib/award.js';
import { byName } from '../../lib/employees.js';
import { GENDER_OPTIONS, LANGUAGES, TYPE_OPTIONS, genderOf, fmtDate, hoursText, labelOf, lastReviewDate, typeOf } from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import ReviewChecklist from './ReviewChecklist.jsx';
import { useDeleteEmployee } from './useDeleteEmployee.js';

export default function StaffTable({ status, filters }) {
  const { data, commit } = useData();
  const { week, openDetail } = useUi();
  const { edit: canEdit, remove: canRemove } = useCan('staff');
  const remove = useDeleteEmployee();
  const [draft, setDraft] = useState(null); // chỉ sửa 1 dòng mỗi lần

  if (!data.employees.length) return <Empty>No staff yet.</Empty>;
  const report = new Map(awardReport(data, week).map((r) => [r.employee, r]));
  const editing = (e) => canEdit && draft?.name === e.userName;
  const change = (changes) => setDraft({ ...draft, ...changes });
  const edit = (e) => setDraft({
    name: e.userName, gender: genderOf(e), employmentType: typeOf(e), languages: [...(e.languages || [])],
  });
  const save = (employee) => {
    const { name, ...changes } = draft;
    setDraft(null);
    if (commit({ employees: data.employees.map((x) => (x === employee ? { ...x, ...changes } : x)) })) status.ok(`Saved ${name}.`);
  };

  const columns = [
    {
      header: 'Staff member',
      cell: (e) => (
        <button type="button" title="View details" onClick={() => openDetail(e)} className="inline-flex items-center gap-2 text-left hover:text-brand-text hover:underline">
          <strong>{e.userName}</strong><PendingBadge employee={e} /><span className="text-muted">›</span>
        </button>
      ),
    },
    {
      header: 'Gender',
      cell: (e) => (editing(e)
        ? <Select aria-label="Gender" options={GENDER_OPTIONS} value={draft.gender} onChange={(ev) => change({ gender: ev.target.value })} />
        : labelOf(GENDER_OPTIONS, genderOf(e))),
    },
    {
      header: 'Contract',
      cell: (e) => (editing(e)
        ? <Select aria-label="Contract" options={TYPE_OPTIONS} value={draft.employmentType} onChange={(ev) => change({ employmentType: ev.target.value })} />
        : labelOf(TYPE_OPTIONS, typeOf(e))),
    },
    {
      header: 'Languages',
      cell: (e) => {
        if (editing(e)) {
          return <ToggleGroup variant="pill" options={LANGUAGES.map((l) => [l, l])} selected={draft.languages}
            onChange={(languages) => change({ languages })} />;
        }
        return e.languages?.length
          ? <div className="flex flex-wrap gap-1.5">{e.languages.map((l) => <Badge key={l} tone="brand">{l}</Badge>)}</div>
          : '—';
      },
    },
    { header: 'Review', cell: (e) => <ReviewChecklist employee={e} /> },
    {
      header: 'Last updated',
      cell: (e) => (lastReviewDate(e) ? fmtDate(lastReviewDate(e)) : '—'),
    },
    { header: '1 week', cell: (e) => hoursText(report.get(e).total) },
    { header: '2 weeks', cell: (e) => hoursText(report.get(e).fortnight) },
    {
      header: 'Actions',
      cell: (e) => (
        <div className="flex justify-end gap-2">
          {editing(e) ? (
            <>
              <IconButton icon="save" label="Save" variant="success" onClick={() => save(e)} />
              <IconButton icon="cancel" label="Cancel" onClick={() => setDraft(null)} />
            </>
          ) : (
            <>
              <IconButton icon="edit" label={`Edit ${e.userName}`} onClick={() => edit(e)} />
            </>
          )}
          {canRemove && <Button size="sm" variant="danger" onClick={() => { if (remove(e)) status.ok(`Deleted ${e.userName}.`); }}>Delete</Button>}
        </div>
      ),
    },
  ];
  const rows = data.employees.filter((e) => matchesFilters(e, filters)).sort(byName);
  if (!rows.length) return <Empty>No staff match the filters.</Empty>;
  return <DataTable columns={columns} rows={rows} rowKey={(e) => e.userName} />;
}
