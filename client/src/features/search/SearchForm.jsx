import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Field, FormRow, Input, Select } from '../../components/ui/Field.jsx';
import ToggleGroup from '../../components/ui/ToggleGroup.jsx';
import { DAYS, GENDER_OPTIONS } from '../../lib/format.js';
import { SUBURB_OPTIONS } from '../../lib/sydney.js';
import { useUi } from '../../state/UiContext.jsx';

export default function SearchForm({ end }) {
  const { search, changeSearch, setSearched, week, pickWeek } = useUi();
  const bind = (key) => ({ value: search[key], onChange: (e) => changeSearch({ [key]: e.target.value }) });
  return (
    <Card>
      <FormRow onSubmit={(e) => { e.preventDefault(); setSearched(true); }}>
        <ToggleGroup legend="Thứ cần người" className="basis-full" options={DAYS.map((d, i) => [i, d])}
          selected={search.days} onChange={(days) => changeSearch({ days })} />
        <Field label="Giờ bắt đầu"><Input type="time" required {...bind('start')} /></Field>
        <Field label="Số giờ làm"><Input type="number" min="0.5" max="24" step="0.5" required className="w-28 max-[800px]:w-full" {...bind('hours')} /></Field>
        <Field label="Giờ kết thúc"><Input type="time" readOnly tabIndex={-1} value={end} className="border-dashed bg-transparent text-brand-text" /></Field>
        <Field label="Giới tính"><Select options={[['', 'Tất cả'], ...GENDER_OPTIONS]} {...bind('gender')} /></Field>
        <Field label="Khu vực (Sydney)"><Input type="search" list="suburbs" autoComplete="off" className="min-w-55 max-[800px]:min-w-0" {...bind('area')} /></Field>
        <datalist id="suburbs">{SUBURB_OPTIONS.map((s) => <option key={s} value={s} />)}</datalist>
        <Field label="Tuần cần người (chọn một ngày)">
          <Input type="date" required value={week} onChange={(e) => { pickWeek(e.target.value); setSearched(false); }} />
        </Field>
        <Button type="submit" variant="primary">Tìm</Button>
      </FormRow>
    </Card>
  );
}
