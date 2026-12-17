import { useState } from 'react';
import { useCan } from '../../auth/SessionContext.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Field, MultiSelect, Select } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import {
  CLIENT_TYPES, GENDER_OPTIONS, LANGUAGES, PERFORMANCE_OPTIONS, PERFORMANCE_TONE, SERVICE_TYPES, SOURCE_OPTIONS, TYPE_OPTIONS, sourceOf, genderOf, labelOf, typeOf,
} from '../../lib/format.js';
import { useData } from '../../state/DataContext.jsx';

const same = (list) => list.map((x) => [x, x]);
const LISTS = [['clientTypes', 'Client type', CLIENT_TYPES], ['serviceTypes', 'Service type', SERVICE_TYPES], ['languages', 'Languages', LANGUAGES]];

// Thông tin của nhân viên ở tab Overview: xem, bấm Edit để sửa rồi Save. Tên không sửa được vì ca làm khớp theo tên.
export default function ProfileCard({ employee }) {
  const { data, commit } = useData();
  const { edit: canEdit } = useCan('staff');
  const status = useMessage();
  const [draft, setDraft] = useState(null);
  const change = (patch) => setDraft((old) => ({ ...old, ...patch }));
  const start = () => {
    status.clear();
    setDraft({
      source: sourceOf(employee), gender: genderOf(employee), employmentType: typeOf(employee), performance: employee.performance || '',
      ...Object.fromEntries(LISTS.map(([key]) => [key, [...(employee[key] || [])]])),
    });
  };
  const save = () => {
    const next = { ...employee, ...draft, source: draft.source === 'own' ? undefined : draft.source, performance: draft.performance || undefined };
    if (commit({ employees: data.employees.map((x) => (x === employee ? next : x)) })) { setDraft(null); status.ok('Saved.'); }
  };

  const view = (label, content) => (
    <div>
      <div className="mb-1 text-xs font-medium text-muted">{label}</div>
      <div className="flex flex-wrap items-center gap-1.5">{content || '—'}</div>
    </div>
  );

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2>Profile</h2>
        {canEdit && (draft ? (
          <div className="flex gap-2">
            <Button variant="primary" onClick={save}>Save</Button>
            <Button onClick={() => setDraft(null)}>Cancel</Button>
          </div>
        ) : <Button onClick={start}>Edit</Button>)}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
        {draft ? (
          <>
            <Field label="Source"><Select options={SOURCE_OPTIONS} value={draft.source} onChange={(e) => change({ source: e.target.value })} /></Field>
            <Field label="Gender"><Select options={GENDER_OPTIONS} value={draft.gender} onChange={(e) => change({ gender: e.target.value })} /></Field>
            <Field label="Contract"><Select options={TYPE_OPTIONS} value={draft.employmentType} onChange={(e) => change({ employmentType: e.target.value })} /></Field>
            <Field label="Performance"><Select options={[['', 'Not rated'], ...PERFORMANCE_OPTIONS]} value={draft.performance} onChange={(e) => change({ performance: e.target.value })} /></Field>
            {LISTS.map(([key, label, all]) => <MultiSelect key={key} legend={label} options={same(all)} selected={draft[key]} onChange={(v) => change({ [key]: v })} />)}
          </>
        ) : (
          <>
            {view('Source', labelOf(SOURCE_OPTIONS, sourceOf(employee)))}
            {view('Gender', labelOf(GENDER_OPTIONS, genderOf(employee)))}
            {view('Contract', labelOf(TYPE_OPTIONS, typeOf(employee)))}
            {view('Performance', employee.performance && <Badge tone={PERFORMANCE_TONE[employee.performance]}>{labelOf(PERFORMANCE_OPTIONS, employee.performance)}</Badge>)}
            {LISTS.map(([key, label]) => <div key={key}>{view(label, employee[key]?.length > 0 && employee[key].map((x) => <Badge key={x} tone="brand">{x}</Badge>))}</div>)}
          </>
        )}
      </div>
      <Message message={status.message} />
    </Card>
  );
}
