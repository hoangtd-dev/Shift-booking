import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Checkbox, Field, FormRow, Input, Select } from '../../components/ui/Field.jsx';
import ToggleGroup from '../../components/ui/ToggleGroup.jsx';
import { DAYS, GENDER_OPTIONS, LANGUAGES } from '../../lib/format.js';
import { SUBURB_OPTIONS } from '../../lib/sydney.js';
import { useUi } from '../../state/UiContext.jsx';

export default function SearchForm({ end }) {
  const { search, changeSearch, setSearched, weekDate, pickWeek } = useUi();
  const bind = (key) => ({ value: search[key], onChange: (e) => changeSearch({ [key]: e.target.value }) });
  return (
    <Card>
      <FormRow onSubmit={(e) => { e.preventDefault(); setSearched(true); }}>
        <ToggleGroup legend="Days needed" className="basis-full" options={DAYS.map((d, i) => [i, d])}
          selected={search.days} onChange={(days) => changeSearch({ days })} />
        <Field label="Start time"><Input type="time" required {...bind('start')} /></Field>
        <Field label="Hours"><Input type="number" min="0.5" max="24" step="0.5" required className="w-28 max-[800px]:w-full" {...bind('hours')} /></Field>
        <Field label="End time"><Input type="time" readOnly tabIndex={-1} value={end} className="border-dashed bg-transparent text-brand-text" /></Field>
        <Field label="Gender"><Select options={[['', 'All'], ...GENDER_OPTIONS]} {...bind('gender')} /></Field>
        <ToggleGroup legend="Language (any of)" variant="pill" className="basis-full" options={LANGUAGES.map((l) => [l, l])}
          selected={search.languages} onChange={(languages) => changeSearch({ languages })} />
        <Field label="Suburb (Sydney)"><Input type="search" list="suburbs" autoComplete="off" className="min-w-55 max-[800px]:min-w-0" {...bind('area')} /></Field>
        <datalist id="suburbs">{SUBURB_OPTIONS.map((s) => <option key={s} value={s} />)}</datalist>
        <Field label="Week needed (pick any day)">
          <Input type="date" required value={weekDate} onChange={(e) => { pickWeek(e.target.value); setSearched(false); }} />
        </Field>
        <Checkbox label="Swap shift (also look for staff who can move a “possible” shift)" checked={search.swap} onChange={(swap) => changeSearch({ swap })} />
        <Button type="submit" variant="primary">Search</Button>
      </FormRow>
    </Card>
  );
}
