import { useEffect, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { chooseFile, clearHandle, savedHandle, syncSupported } from '../../lib/syncFile.js';

// Chọn file backup mà nút Sync trên header sẽ đọc
export default function SyncCard() {
  const status = useMessage();
  const [name, setName] = useState('');
  useEffect(() => { savedHandle().then((h) => setName(h?.name || '')).catch(() => {}); }, []);

  const choose = async () => {
    try {
      setName((await chooseFile()).name);
      status.ok('Saved. Use the Sync button in the header to import this file.');
    } catch (e) {
      if (e.name !== 'AbortError') status.error(e.message);
    }
  };
  const clear = async () => { await clearHandle(); setName(''); };

  return (
    <Card title="Sync file">
      <p className="mb-3 text-[13px] text-muted">
        Choose the backup file (.zip or .json), for example <strong>Downloads/backup.zip</strong>. The Sync button in the header then imports it in one click.
        The browser asks you to pick the file once; it cannot read a typed path.
      </p>
      {syncSupported() ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[13px]">{name ? <>Current file: <strong>{name}</strong></> : 'No file chosen.'}</span>
          <Button onClick={choose}>{name ? 'Change file' : 'Choose file'}</Button>
          {name && <Button variant="ghost" onClick={clear}>Remove</Button>}
        </div>
      ) : <p className="text-[13px] text-warn">This browser cannot remember a file. Sync will ask you to pick the file each time (Chrome or Edge can remember it).</p>}
      <Message message={status.message} />
    </Card>
  );
}
