import { Field, Input, Select } from '../../components/ui/Field.jsx';
import { GENDER_OPTIONS, LANGUAGES, TYPE_OPTIONS, genderOf, typeOf } from '../../lib/format.js';
import { normName } from '../../lib/names.js';

export const NO_FILTER = { name: '', gender: '', type: '', language: '', pending: '' };

export const matchesFilters = (e, f) =>
  normName(e.userName).includes(normName(f.name)) &&
  (!f.gender || genderOf(e) === f.gender) &&
  (!f.type || typeOf(e) === f.type) &&
  (!f.language || !!e.languages?.includes(f.language)) &&
  (!f.pending || !!e.pending === (f.pending === 'pending'));

const ALL = ['', 'Tất cả'];

export default function StaffFilters({ filters, onChange }) {
  const bind = (key) => ({ value: filters[key], onChange: (e) => onChange({ ...filters, [key]: e.target.value }) });
  return (
    <>
      <Field label="Tìm theo tên"><Input type="search" {...bind('name')} /></Field>
      <Field label="Giới tính"><Select options={[ALL, ...GENDER_OPTIONS]} {...bind('gender')} /></Field>
      <Field label="Hợp đồng"><Select options={[ALL, ...TYPE_OPTIONS]} {...bind('type')} /></Field>
      <Field label="Ngôn ngữ"><Select options={[ALL, ...LANGUAGES.map((l) => [l, l])]} {...bind('language')} /></Field>
      <Field label="Trạng thái"><Select options={[ALL, ['pending', 'Pending'], ['approved', 'Đã duyệt']]} {...bind('pending')} /></Field>
    </>
  );
}
