import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Textarea } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { readBrokenShift } from '../../lib/travelImport.js';
import { useData } from '../../state/DataContext.jsx';

// Chuyển paid travel từ app BrokenShift sang: dán dữ liệu { breaks, day, employee, km } (JSON)
export default function TravelImportCard() {
  const { data, settings, saveShared } = useData();
  const status = useMessage();

  const [text, setText] = useState('');

  const runImport = () => {
    try {
      const got = readBrokenShift(data, text, settings.shared.travelRows || []);
      if (got.matched || got.added || got.pending) saveShared({ travelRows: got.rows });
      setText('');
      status.ok([
        `${got.matched} km updated on current paid travel`,
        `${got.added} upcoming`,
        got.pending && `${got.pending} to review in Travel costs`,
        got.same && `${got.same} already imported`,
        got.invalid && `${got.invalid} invalid`,
        got.unmatched.length && `not in staff list: ${got.unmatched.join(', ')}`,
        got.external.length && `skipped external: ${got.external.join(', ')}`,
      ].filter(Boolean).join(' · '));
    } catch (e) {
      status.error(e.message);
    }
  };

  return (
    <Card title="Import paid travel">
      <Textarea aria-label="Paid travel data" placeholder='[{ "breaks": 1, "day": 0, "employee": "Name", "km": 4.5 }]' value={text} onChange={(e) => setText(e.target.value)} />
      <Button variant="primary" disabled={!text.trim()} onClick={runImport}>Import</Button>
      <Message message={status.message} />
    </Card>
  );
}
