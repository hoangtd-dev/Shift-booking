import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/cn.js';

const GAP = 4;

// Trong hộp thoại <dialog> (lớp trên cùng của trình duyệt) thì phải vẽ bên trong chính nó, nếu không sẽ bị che phía sau
export const portalRoot = (el) => el?.closest('dialog') || document.body;

/* Hộp thả xuống dùng chung (Select, MultiSelect, TimeInput). Vẽ ra ngoài bảng / thẻ nên không bị cắt,
   tự lật lên trên khi dưới không đủ chỗ; đóng khi bấm ra ngoài, nhấn Esc hoặc cuộn trang. */
export default function Popup({ anchor, onClose, className, children, ...props }) {
  const box = useRef(null);
  const [pos, setPos] = useState(null);

  useLayoutEffect(() => {
    const r = anchor.current.getBoundingClientRect();
    const below = window.innerHeight - r.bottom - GAP - 8;
    const above = r.top - GAP - 8;
    const up = below < 200 && above > below;
    const maxHeight = Math.min(300, Math.max(120, up ? above : below));
    const left = Math.max(8, Math.min(r.left, window.innerWidth - Math.max(r.width, 200) - 8));
    setPos({ left, minWidth: r.width, maxHeight, ...(up ? { bottom: window.innerHeight - r.top + GAP } : { top: r.bottom + GAP }) });
  }, [anchor]);

  useEffect(() => {
    const away = (ev) => { if (!box.current?.contains(ev.target) && !anchor.current?.contains(ev.target)) onClose(); };
    const key = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); onClose(); } }; // preventDefault: Esc chỉ đóng hộp thả, không đóng luôn hộp thoại bên dưới
    const scroll = (ev) => { if (!box.current?.contains(ev.target)) onClose(); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', key);
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', key);
      window.removeEventListener('scroll', scroll, true);
      window.removeEventListener('resize', onClose);
    };
  }, [anchor, onClose]);

  return createPortal(
    <div ref={box} data-popup style={pos || { visibility: 'hidden' }}
      className={cn('fixed z-50 overflow-auto rounded-xl border border-line bg-surface p-1 shadow-lg', className)} {...props}>
      {children}
    </div>,
    portalRoot(anchor.current),
  );
}

export const Chevron = ({ open }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('size-4 shrink-0 fill-none stroke-current stroke-2 text-muted transition [stroke-linecap:round] [stroke-linejoin:round]', open && 'rotate-180')}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export const Tick = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
    <path d="M5 13l4 4L19 7" />
  </svg>
);

// Ô bấm để mở hộp thả: cùng kiểu với ô nhập
export const TRIGGER = 'flex min-h-10.5 w-full max-w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-line bg-surface-2 px-3 py-2 ' +
  'text-left text-[14.5px] font-normal text-ink outline-none transition hover:border-line-strong focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/25 ' +
  'disabled:cursor-not-allowed disabled:opacity-60 aria-expanded:border-brand';

// Ô ẩn để trình duyệt vẫn báo "required" cho ô chọn tuỳ biến
export const RequiredProbe = ({ value, required }) => (required
  ? <input tabIndex={-1} aria-hidden="true" required value={value} onChange={() => {}} className="pointer-events-none absolute inset-x-0 bottom-0 h-0 opacity-0" />
  : null);
