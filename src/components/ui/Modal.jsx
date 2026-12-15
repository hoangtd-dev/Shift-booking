import { useEffect, useRef } from 'react';

/* Popup dùng chung (thẻ <dialog>: tự khóa phần nền, đóng bằng Esc,
   bấm ra ngoài cũng đóng; nền không cuộn được (xem index.css)). Chỉ render khi đang mở. */
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  // chỉ đóng khi nhấn VÀ thả đều ở ngoài khung (kéo chọn chữ rồi thả ra ngoài thì không đóng)
  const pressedOutside = useRef(false);
  const outside = (ev) => {
    if (ev.target !== ref.current) return false;
    const r = ref.current.getBoundingClientRect();
    return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
  };
  // đang mở hộp thả thì lần bấm đầu chỉ đóng hộp thả
  const press = (ev) => { pressedOutside.current = outside(ev) && !ref.current.querySelector('[data-popup]'); };
  const click = (ev) => { if (pressedOutside.current && outside(ev)) ref.current.close(); };
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onMouseDown={press} onClick={click}
      className="m-auto max-h-[90vh] w-[min(640px,calc(100vw-24px))] overflow-auto overscroll-contain rounded-2xl border border-line-strong bg-surface p-5 text-ink backdrop:bg-black/40">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2>{title}</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg px-2 text-muted hover:bg-surface-2 hover:text-ink">✕</button>
      </div>
      {children}
    </dialog>
  );
}
