import { useEffect, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Warning } from '../../components/ui/Notice.jsx';
import Message, { useMessage } from '../../components/ui/Message.jsx';
import { formatSync } from './useSync.js';
import { useUi } from '../../state/UiContext.jsx';
import { chooseFile, clearHandle, savedHandle, syncSupported } from '../../lib/syncFile.js';

// Chọn file backup mà nút Sync trong sidebar sẽ đọc
export default function SyncCard() {
  const status = useMessage();
  const { needSync, setNeedSync, lastSync } = useUi();
  const [name, setName] = useState('');
  useEffect(() => { savedHandle().then((h) => setName(h?.name || '')).catch(() => {}); }, []);

  const choose = async () => {
    try {
      setName((await chooseFile()).name);
      setNeedSync(false);
      status.ok('Saved. Use the Sync button in the sidebar to import this file.');
    } catch (e) {
      if (e.name !== 'AbortError') status.error(e.message);
    }
  };
  const clear = async () => { await clearHandle(); setName(''); };

  return (
    <Card title="Sync file">
      <p className="mb-3 text-[13px] text-muted">
        Set up once: choose the backup file (.zip or .json), for example <strong>Downloads/backup.zip</strong>. It is remembered, and the Sync button in the sidebar then imports it in one click.
        Until a file is chosen, Sync brings you here. The browser cannot read a typed path, so you pick the file with the file chooser.
      </p>
      {syncSupported() ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[13px]">{name ? <>Current file: <strong>{name}</strong></> : 'No file chosen.'}</span>
          <Button onClick={choose}>{name ? 'Change file' : 'Choose file'}</Button>
          {name && <Button variant="ghost" onClick={clear}>Remove</Button>}
        </div>
      ) : <p className="text-[13px] text-warn">This browser cannot remember a file. Sync will ask you to pick the file each time (Chrome or Edge can remember it).</p>}
      {needSync && !name && <Warning>Sync needs a file first. Choose it once here, then the Sync button works every time.</Warning>}
      <p className="mt-3 text-[13px] text-muted">Last sync: <strong className="text-ink">{formatSync(lastSync)}</strong></p>
      <Message message={status.message} />
    </Card>
  );
}
