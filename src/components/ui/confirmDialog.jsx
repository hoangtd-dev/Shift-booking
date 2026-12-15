import { createRoot } from 'react-dom/client';
import Button from './Button.jsx';
import Modal from './Modal.jsx';

/* Hộp xác nhận thay cho confirm() của trình duyệt: `if (!await confirmDialog({...})) return;`
   Trả về true khi bấm nút xác nhận; Cancel, ✕ và Esc trả về false. */
export function confirmDialog({ title, message, confirmLabel = 'Delete', variant = 'danger' }) {
  return new Promise((resolve) => {
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    let done = false;
    const answer = (ok) => {
      if (done) return;
      done = true;
      root.unmount();
      host.remove();
      resolve(ok);
    };
    root.render(
      <Modal title={title} onClose={() => answer(false)}>
        <p className="whitespace-pre-line">{message}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button onClick={() => answer(false)}>Cancel</Button>
          <Button variant={variant} onClick={() => answer(true)}>{confirmLabel}</Button>
        </div>
      </Modal>,
    );
  });
}
