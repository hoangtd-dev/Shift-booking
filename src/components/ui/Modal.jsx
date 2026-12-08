import { useEffect, useRef } from 'react';

/* Popup dùng chung (thẻ <dialog>: tự khóa phần nền, đóng bằng Esc). Chỉ render khi đang mở. */
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose}
      className="m-auto max-h-[90vh] w-[min(640px,calc(100vw-24px))] overflow-auto rounded-2xl border border-line-strong bg-surface p-5 text-ink shadow-2xl backdrop:bg-black/40">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2>{title}</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg px-2 text-muted hover:bg-surface-2 hover:text-ink">✕</button>
      </div>
      {children}
    </dialog>
  );
}
