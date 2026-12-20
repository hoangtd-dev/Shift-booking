import Card from '../../components/ui/Card.jsx';
import { FileInput } from '../../components/ui/Field.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { readBrokenShift } from '../../lib/travelImport.js';
import { useData } from '../../state/DataContext.jsx';

// Chuyển paid travel từ app BrokenShift sang: chọn file "Export data (JSON)" của app đó
export default function TravelImportCard() {
  const { data, settings, saveShared } = useData();
  const status = useMessage();

  const load = async (ev) => {
    const input = ev.target;
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    try {
      const got = readBrokenShift(data, await file.text(), settings.shared.travelRows || []);
      if (got.matched || got.added || got.pending) saveShared({ travelRows: got.rows });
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
    <Card title="Import from BrokenShift">
      <FileInput onChange={load} />
      <Message message={status.message} />
    </Card>
  );
}
