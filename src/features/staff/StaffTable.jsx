import { matchesFilters } from './StaffFilters.jsx';
import { useCan } from '../../auth/SessionContext.jsx';
import { useState } from 'react';
import Badge, { PendingBadge } from '../../components/ui/Badge.jsx';
import { Empty } from '../../components/ui/Card.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { MultiSelect, Select } from '../../components/ui/Field.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import BadgeList from '../../components/ui/BadgeList.jsx';
import CopyButton from '../../components/ui/CopyButton.jsx';
import ColumnPicker from '../../components/ui/ColumnPicker.jsx';
import { awardReport } from '../../lib/award.js';
import { byName } from '../../lib/employees.js';
import { CLIENT_TYPES, SERVICE_TYPES, SOURCE_OPTIONS, sourceOf, GENDER_OPTIONS, LANGUAGES, PERFORMANCE_OPTIONS, PERFORMANCE_TONE, TYPE_OPTIONS, genderOf, hoursText, labelOf, reviewProgress, typeOf } from '../../lib/format.js';
import { useLocalPref } from '../../state/useLocalPref.js';
import { useData } from '../../state/DataContext.jsx';
import { useUi } from '../../state/UiContext.jsx';
import { useDeleteEmployee } from './useDeleteEmployee.js';

const SORTS = [['name', 'Sort: Name'], ['pending-desc', 'Sort: Most pending'], ['pending-asc', 'Sort: Fewest pending']];
const pendingCount = (e) => { const { done, total } = reviewProgress(e); return total - done; };

export default function StaffTable({ status, filters }) {
  const { data, commit } = useData();
  const { week, openDetail } = useUi();
  const { edit: canEdit, remove: canRemove } = useCan('staff');
  const remove = useDeleteEmployee();
  const [draft, setDraft] = useState(null); // chỉ sửa 1 dòng mỗi lần
  const [hidden, setHidden] = useLocalPref('staff-columns-hidden', []); // cột đang ẩn, riêng từng máy / tài khoản

  const [sort, setSort] = useLocalPref('staff-sort', 'name');
  if (!data.employees.length) return <Empty>No staff yet.</Empty>;
  const report = new Map(awardReport(data, week).map((r) => [r.employee, r]));
  const editing = (e) => canEdit && draft?.name === e.userName;
  const change = (changes) => setDraft({ ...draft, ...changes });
  const edit = (e) => setDraft({
    name: e.userName, source: sourceOf(e), gender: genderOf(e), employmentType: typeOf(e), languages: [...(e.languages || [])], performance: e.performance || '', clientTypes: [...(e.clientTypes || [])], serviceTypes: [...(e.serviceTypes || [])],
  });
  const save = (employee) => {
    const { name, ...changes } = draft;
    setDraft(null);
    if (commit({ employees: data.employees.map((x) => (x === employee ? { ...x, ...changes, source: changes.source === 'own' ? undefined : changes.source, performance: changes.performance || undefined } : x)) })) status.ok(`Saved ${name}.`);
  };

  const columns = [
    {
      header: 'Staff member',
      sticky: 'left',
      cell: (e) => (
        <div className="flex items-center gap-1.5">
          <button type="button" title="View details" onClick={() => openDetail(e)} className="inline-flex items-center gap-2 text-left hover:text-brand-text hover:underline">
            <strong>{e.userName}</strong><PendingBadge employee={e} count /><span className="text-muted">›</span>
          </button>
          <CopyButton text={e.userName} />
        </div>
      ),
    },
    {
      id: 'source',
      header: 'Source',
      cell: (e) => {
        if (editing(e)) return <Select aria-label="Source" options={SOURCE_OPTIONS} value={draft.source} onChange={(ev) => change({ source: ev.target.value })} />;
        return sourceOf(e) === 'own' ? 'Own' : <Badge tone="brand">{labelOf(SOURCE_OPTIONS, sourceOf(e))}</Badge>;
      },
    },
    {
      id: 'gender',
      header: 'Gender',
      cell: (e) => (editing(e)
        ? <Select aria-label="Gender" options={GENDER_OPTIONS} value={draft.gender} onChange={(ev) => change({ gender: ev.target.value })} />
        : labelOf(GENDER_OPTIONS, genderOf(e))),
    },
    {
      id: 'contract',
      header: 'Contract',
      cell: (e) => (editing(e)
        ? <Select aria-label="Contract" options={TYPE_OPTIONS} value={draft.employmentType} onChange={(ev) => change({ employmentType: ev.target.value })} />
        : labelOf(TYPE_OPTIONS, typeOf(e))),
    },
    {
      id: 'clientTypes',
      header: 'Client type',
      cell: (e) => {
        if (editing(e)) {
          return <MultiSelect aria-label="Client type" options={CLIENT_TYPES.map((t) => [t, t])} selected={draft.clientTypes} onChange={(clientTypes) => change({ clientTypes })} />;
        }
        return <BadgeList items={e.clientTypes} />;
      },
    },
    {
      id: 'serviceTypes',
      header: 'Service type',
      cell: (e) => {
        if (editing(e)) {
          return <MultiSelect aria-label="Service type" options={SERVICE_TYPES.map((t) => [t, t])} selected={draft.serviceTypes} onChange={(serviceTypes) => change({ serviceTypes })} />;
        }
        return <BadgeList items={e.serviceTypes} />;
      },
    },
    {
      id: 'performance',
      header: 'Performance',
      cell: (e) => {
        if (editing(e)) return <Select aria-label="Performance" options={[['', 'Not rated'], ...PERFORMANCE_OPTIONS]} value={draft.performance} onChange={(ev) => change({ performance: ev.target.value })} />;
        return e.performance ? <Badge tone={PERFORMANCE_TONE[e.performance]}>{labelOf(PERFORMANCE_OPTIONS, e.performance)}</Badge> : '—';
      },
    },
    {
      id: 'languages',
      header: 'Languages',
      cell: (e) => {
        if (editing(e)) {
          return <MultiSelect aria-label="Languages" options={LANGUAGES.map((l) => [l, l])} selected={draft.languages} onChange={(languages) => change({ languages })} />;
        }
        return <BadgeList items={e.languages} tone="brand" />;
      },
    },
    { id: 'updatedBy', header: 'Updated by', cell: (e) => e.updatedBy || '—' },
    { id: 'week1', header: '1 week', cell: (e) => hoursText(report.get(e).total) },
    { id: 'week2', header: '2 weeks', cell: (e) => hoursText(report.get(e).fortnight) },
    {
      header: 'Actions',
      sticky: 'right',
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
          {canRemove && <IconButton icon="delete" label={`Delete ${e.userName}`} variant="danger" onClick={async () => { if (await remove(e)) status.ok(`Deleted ${e.userName}.`); }} />}
        </div>
      ),
    },
  ];
  const optional = columns.filter((c) => c.id);
  const shown = columns.filter((c) => !c.id || !hidden.includes(c.id));
  // cùng số mục còn thiếu thì xếp theo tên
  const direction = { 'pending-desc': -1, 'pending-asc': 1 }[sort] || 0;
  const rows = data.employees.filter((e) => matchesFilters(e, filters))
    .sort((a, b) => direction * (pendingCount(a) - pendingCount(b)) || byName(a, b));
  if (!rows.length) return <Empty>No staff match the filters.</Empty>;
  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-end gap-2">
        <Select aria-label="Sort staff" options={SORTS} value={sort} onChange={(e) => setSort(e.target.value)} />
        <ColumnPicker columns={optional.map((c) => [c.id, c.header])} hidden={hidden} onChange={setHidden} />
      </div>
      <DataTable columns={shown} rows={rows} rowKey={(e) => e.userName} />
    </>
  );
}
