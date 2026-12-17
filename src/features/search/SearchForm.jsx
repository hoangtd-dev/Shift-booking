import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Checkbox, Combobox, DateInput, Field, FormRow, Input, MultiSelect, Select, TimeInput } from '../../components/ui/Field.jsx';
import ToggleGroup from '../../components/ui/ToggleGroup.jsx';
import { cn } from '../../lib/cn.js';
import { CLIENT_TYPES, DAYS, GENDER_OPTIONS, LANGUAGES, PERFORMANCE_OPTIONS, SERVICE_TYPES, SOURCE_OPTIONS, TYPE_OPTIONS, labelOf } from '../../lib/format.js';
import { SUBURB_OPTIONS } from '../../lib/sydney.js';
import { useUi } from '../../state/UiContext.jsx';

const same = (list) => list.map((x) => [x, x]);
// bộ lọc phụ: [khoá, nhãn, lựa chọn]
const SELECTS = [
  ['source', 'Source', SOURCE_OPTIONS],
  ['gender', 'Gender', GENDER_OPTIONS],
  ['type', 'Contract', TYPE_OPTIONS],
  ['clientType', 'Client type', same(CLIENT_TYPES)],
  ['serviceType', 'Service type', same(SERVICE_TYPES)],
  ['performance', 'Performance', [...PERFORMANCE_OPTIONS, ['none', 'Not rated']]],
  ['pending', 'Status', [['pending', 'Pending'], ['approved', 'Approved']]],
];
const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3';

/* Bố cục 3 phần: (1) khi nào - bắt buộc, (2) bộ lọc nhân viên - gập lại, đang lọc gì thì hiện thành thẻ để bỏ nhanh,
   (3) hàng nút. Thêm bộ lọc mới chỉ cần thêm vào SELECTS, phần chính không dài ra. */
export default function SearchForm({ end }) {
  const { search, changeSearch, setSearched, weekDate, pickWeek, resetSearch } = useUi();
  const [open, setOpen] = useState(false);
  const bind = (key) => ({ value: search[key], onChange: (e) => changeSearch({ [key]: e.target.value }) });

  const active = [
    search.name && ['name', `Name: ${search.name}`, ''],
    ...SELECTS.filter(([key]) => search[key]).map(([key, label, options]) => [key, `${label}: ${labelOf(options, search[key])}`, '']),
    search.languages.length > 0 && ['languages', `Language: ${search.languages.join(', ')}`, []],
  ].filter(Boolean);

  return (
    <Card>
      <FormRow className="flex-col flex-nowrap! items-stretch! gap-4!" onSubmit={(e) => { e.preventDefault(); setSearched(true); }}>
        <ToggleGroup required legend="Days needed" variant="compact" options={DAYS.map((d, i) => [i, d.slice(0, 3)])}
          selected={search.days} onChange={(days) => changeSearch({ days })} />

        <div className={GRID}>
          <Field label="Week needed">
            <DateInput weekRow required value={weekDate} onChange={(e) => { pickWeek(e.target.value); setSearched(false); }} />
          </Field>
          <Field label="Start time"><TimeInput required {...bind('start')} /></Field>
          <Field label="Hours"><Input type="number" min="0.5" max="24" step="0.5" required className="w-full" {...bind('hours')} /></Field>
          <Field label="Suburb (Sydney)"><Combobox options={SUBURB_OPTIONS} {...bind('area')} /></Field>
        </div>
        {end && <p className="-mt-2 text-[13px] text-muted">Looking for {search.start} – {end}{end <= search.start && ' (overnight)'}</p>}

        <div className="border-t border-line pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              <span aria-hidden="true" className={cn('mr-1 inline-block transition-transform', open && 'rotate-90')}>▸</span>
              Staff filters{active.length > 0 && <span className="ml-2 rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">{active.length}</span>}
            </Button>
            {active.map(([key, label, empty]) => (
              <span key={key} className="inline-flex items-center gap-1 rounded-full bg-brand/15 py-1 pr-1 pl-3 text-xs font-semibold text-brand-text">
                {label}
                <button type="button" aria-label={`Remove filter ${label}`} onClick={() => changeSearch({ [key]: empty })}
                  className="grid size-5 place-items-center rounded-full hover:bg-brand/25">×</button>
              </span>
            ))}
          </div>
          {open && (
            <div className={cn(GRID, 'mt-3 rounded-xl bg-surface-2/60 p-3')}>
              <Field label="Search by name"><Input type="search" className="w-full" {...bind('name')} /></Field>
              {SELECTS.map(([key, label, options]) => (
                <Field key={key} label={label}><Select options={[['', 'All'], ...options]} {...bind(key)} /></Field>
              ))}
              <MultiSelect block legend="Language (any of)" placeholder="Any language" options={same(LANGUAGES)}
                selected={search.languages} onChange={(languages) => changeSearch({ languages })} />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <Checkbox label="Swap shift" checked={search.swap} onChange={(swap) => changeSearch({ swap })} />
          <div className="flex gap-2">
            <Button onClick={resetSearch}>Reset</Button>
            <Button type="submit" variant="primary">Search</Button>
          </div>
        </div>
      </FormRow>
    </Card>
  );
}
