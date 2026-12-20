import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { DateInput, Field, FormRow, Input } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { mondayOf } from '../../lib/dates.js';
import { payOf } from '../../lib/payroll.js';
import { useData } from '../../state/DataContext.jsx';

const RATES = [['level2Rate', 'Level 2 hourly rate ($)'], ['allowance1', 'Broken shift allowance, 1 break ($)'], ['allowance2', 'Broken shift allowance, 2 breaks ($)']];

// Chu kỳ payroll 2 tuần và đơn giá (superadmin)
export default function PayrollCard() {
  const { settings, saveShared } = useData();
  const [form, setForm] = useState(() => payOf(settings.shared));
  const status = useMessage();

  const submit = (ev) => {
    ev.preventDefault();
    const rates = Object.fromEntries(RATES.map(([key]) => [key, Number(form[key])]));
    if (Object.values(rates).some((n) => !(n > 0))) return status.error('Rates must be greater than 0.');
    saveShared({ ...rates, payrollStart: form.payrollStart });
    return status.ok('Saved.');
  };

  return (
    <Card title="Payroll">
      <FormRow onSubmit={submit}>
        <Field label="Fortnight starts (Monday)"><DateInput required weekRow value={form.payrollStart} onChange={(e) => setForm({ ...form, payrollStart: mondayOf(e.target.value) })} /></Field>
        {RATES.map(([key, label]) => (
          <Field key={key} label={label}><Input type="number" min="0" step="0.01" required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></Field>
        ))}
        <Button type="submit" variant="primary">Save</Button>
        <Message message={status.message} />
      </FormRow>
    </Card>
  );
}
