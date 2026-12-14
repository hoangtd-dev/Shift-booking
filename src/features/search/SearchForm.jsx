import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Checkbox, Combobox, DateInput, Field, FormRow, Input, MultiSelect, Select, TimeInput } from '../../components/ui/Field.jsx';
import ToggleGroup from '../../components/ui/ToggleGroup.jsx';
import { CLIENT_TYPES, DAYS, GENDER_OPTIONS, LANGUAGES, PERFORMANCE_OPTIONS, SERVICE_TYPES, TYPE_OPTIONS } from '../../lib/format.js';
import { SUBURB_OPTIONS } from '../../lib/sydney.js';
import { useUi } from '../../state/UiContext.jsx';

const ALL = ['', 'All'];

export default function SearchForm({ end }) {
  const { search, changeSearch, setSearched, weekDate, pickWeek, resetSearch } = useUi();
  const bind = (key) => ({ value: search[key], onChange: (e) => changeSearch({ [key]: e.target.value }) });
  return (
    <Card>
      <FormRow onSubmit={(e) => { e.preventDefault(); setSearched(true); }}>
        <ToggleGroup required legend="Days needed" className="basis-full" options={DAYS.map((d, i) => [i, d])}
          selected={search.days} onChange={(days) => changeSearch({ days })} />
        <Field label="Start time"><TimeInput required {...bind('start')} /></Field>
        <Field label="Hours"><Input type="number" min="0.5" max="24" step="0.5" required className="w-28 max-[800px]:w-full" {...bind('hours')} /></Field>
        <Field label="End time"><TimeInput readOnly tabIndex={-1} value={end} className="border-dashed bg-transparent text-brand-text" /></Field>
        <Field label="Gender"><Select options={[ALL, ...GENDER_OPTIONS]} {...bind('gender')} /></Field>
        <Field label="Search by name"><Input type="search" {...bind('name')} /></Field>
        <Field label="Contract"><Select options={[ALL, ...TYPE_OPTIONS]} {...bind('type')} /></Field>
        <Field label="Client type"><Select options={[ALL, ...CLIENT_TYPES.map((t) => [t, t])]} {...bind('clientType')} /></Field>
        <Field label="Service type"><Select options={[ALL, ...SERVICE_TYPES.map((t) => [t, t])]} {...bind('serviceType')} /></Field>
        <Field label="Performance"><Select options={[ALL, ...PERFORMANCE_OPTIONS, ['none', 'Not rated']]} {...bind('performance')} /></Field>
        <Field label="Status"><Select options={[ALL, ['pending', 'Pending'], ['approved', 'Approved']]} {...bind('pending')} /></Field>
        <MultiSelect legend="Language (any of)" placeholder="Any language" options={LANGUAGES.map((l) => [l, l])}
          selected={search.languages} onChange={(languages) => changeSearch({ languages })} />
        <Field label="Suburb (Sydney)"><Combobox options={SUBURB_OPTIONS} className="min-w-55 max-[800px]:min-w-0" {...bind('area')} /></Field>
        <Field label="Week needed (pick any day)">
          <DateInput weekRow required value={weekDate} onChange={(e) => { pickWeek(e.target.value); setSearched(false); }} />
        </Field>
        <Checkbox label="Swap shift" checked={search.swap} onChange={(swap) => changeSearch({ swap })} />
        <Button type="submit" variant="primary">Search</Button>
        <Button type="button" onClick={resetSearch}>Reset</Button>
      </FormRow>
    </Card>
  );
}
