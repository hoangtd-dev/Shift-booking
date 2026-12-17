import { Field, Input, Select } from '../../components/ui/Field.jsx';
import { CLIENT_TYPES, SERVICE_TYPES, GENDER_OPTIONS, LANGUAGES, PERFORMANCE_OPTIONS, SOURCE_OPTIONS, TYPE_OPTIONS, genderOf, isPending, sourceOf, typeOf } from '../../lib/format.js';
import { normName } from '../../lib/names.js';

export const NO_FILTER = { name: '', gender: '', type: '', language: '', clientType: '', serviceType: '', performance: '', pending: '', source: '' };

export const matchesFilters = (e, f) =>
  normName(e.userName).includes(normName(f.name)) &&
  (!f.source || sourceOf(e) === f.source) &&
  (!f.gender || genderOf(e) === f.gender) &&
  (!f.type || typeOf(e) === f.type) &&
  (!f.language || !!e.languages?.includes(f.language)) &&
  (!f.clientType || !!e.clientTypes?.includes(f.clientType)) &&
  (!f.serviceType || !!e.serviceTypes?.includes(f.serviceType)) &&
  (!f.performance || (f.performance === 'none' ? !e.performance : e.performance === f.performance)) &&
  (!f.pending || isPending(e) === (f.pending === 'pending'));

const ALL = ['', 'All'];

export default function StaffFilters({ filters, onChange }) {
  const bind = (key) => ({ value: filters[key], onChange: (e) => onChange({ ...filters, [key]: e.target.value }) });
  return (
    <>
      <Field label="Search by name"><Input type="search" {...bind('name')} /></Field>
      <Field label="Source"><Select options={[ALL, ...SOURCE_OPTIONS]} {...bind('source')} /></Field>
      <Field label="Gender"><Select options={[ALL, ...GENDER_OPTIONS]} {...bind('gender')} /></Field>
      <Field label="Contract"><Select options={[ALL, ...TYPE_OPTIONS]} {...bind('type')} /></Field>
      <Field label="Language"><Select options={[ALL, ...LANGUAGES.map((l) => [l, l])]} {...bind('language')} /></Field>
      <Field label="Client type"><Select options={[ALL, ...CLIENT_TYPES.map((t) => [t, t])]} {...bind('clientType')} /></Field>
      <Field label="Service type"><Select options={[ALL, ...SERVICE_TYPES.map((t) => [t, t])]} {...bind('serviceType')} /></Field>
      <Field label="Performance"><Select options={[ALL, ...PERFORMANCE_OPTIONS, ['none', 'Not rated']]} {...bind('performance')} /></Field>
      <Field label="Status"><Select options={[ALL, ['pending', 'Pending'], ['approved', 'Approved']]} {...bind('pending')} /></Field>
    </>
  );
}
