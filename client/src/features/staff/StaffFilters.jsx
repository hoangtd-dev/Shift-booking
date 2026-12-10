import { Field, Input, Select } from '../../components/ui/Field.jsx';
import { GENDER_OPTIONS, LANGUAGES, TYPE_OPTIONS, genderOf, isPending, typeOf } from '../../lib/format.js';
import { normName } from '../../lib/names.js';

export const NO_FILTER = { name: '', gender: '', type: '', language: '', pending: '' };

export const matchesFilters = (e, f) =>
  normName(e.userName).includes(normName(f.name)) &&
  (!f.gender || genderOf(e) === f.gender) &&
  (!f.type || typeOf(e) === f.type) &&
  (!f.language || !!e.languages?.includes(f.language)) &&
  (!f.pending || isPending(e) === (f.pending === 'pending'));

const ALL = ['', 'All'];

export default function StaffFilters({ filters, onChange }) {
  const bind = (key) => ({ value: filters[key], onChange: (e) => onChange({ ...filters, [key]: e.target.value }) });
  return (
    <>
      <Field label="Search by name"><Input type="search" {...bind('name')} /></Field>
      <Field label="Gender"><Select options={[ALL, ...GENDER_OPTIONS]} {...bind('gender')} /></Field>
      <Field label="Contract"><Select options={[ALL, ...TYPE_OPTIONS]} {...bind('type')} /></Field>
      <Field label="Language"><Select options={[ALL, ...LANGUAGES.map((l) => [l, l])]} {...bind('language')} /></Field>
      <Field label="Status"><Select options={[ALL, ['pending', 'Pending'], ['approved', 'Approved']]} {...bind('pending')} /></Field>
    </>
  );
}
