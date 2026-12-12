import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/cn.js';
import Badge from './Badge.jsx';
import { portalRoot } from './Popup.jsx';

const PAD = 8; // lề trong của thẻ mở rộng

/* Danh sách nhãn gọn cho bảng: hiện giá trị đầu và "+N". Rê chuột vào thì thẻ mở rộng tại đúng chỗ đó và hiện đủ giá trị;
   bấm vào thì thẻ được giữ lại (bấm ra ngoài hoặc Esc để đóng), dùng được cả trên máy cảm ứng và bằng bàn phím. */
export default function BadgeList({ items, tone = 'neutral' }) {
  const trigger = useRef(null);
  const card = useRef(null);
  const [box, setBox] = useState(null); // vị trí thẻ khi đang mở
  const [pinned, setPinned] = useState(false);

  const open = () => {
    const r = trigger.current.getBoundingClientRect();
    setBox({ left: Math.max(4, Math.min(r.left - PAD, window.innerWidth - 300)), top: Math.max(4, r.top - PAD), width: Math.max(r.width + PAD * 2, 150) });
  };
  const close = () => { setBox(null); setPinned(false); };
  const leave = (ev) => {
    if (pinned || card.current?.contains(ev.relatedTarget) || trigger.current?.contains(ev.relatedTarget)) return;
    close();
  };

  useEffect(() => {
    if (!box) return undefined;
    const away = (ev) => { if (!card.current?.contains(ev.target) && !trigger.current?.contains(ev.target)) close(); };
    const key = (ev) => ev.key === 'Escape' && close();
    document.addEventListener('mousedown', away);
    window.addEventListener('keydown', key);
    window.addEventListener('scroll', close, true);
    return () => { document.removeEventListener('mousedown', away); window.removeEventListener('keydown', key); window.removeEventListener('scroll', close, true); };
  }, [box]);

  if (!items?.length) return '—';
  const [first, ...rest] = items;
  if (!rest.length) return <Badge tone={tone}>{first}</Badge>;
  return (
    <>
      <button ref={trigger} type="button" onMouseEnter={open} onMouseLeave={leave} onFocus={open} onClick={() => { open(); setPinned(true); }}
        aria-expanded={!!box} aria-label={items.join(', ')} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full whitespace-nowrap">
        <Badge tone={tone}>{first}</Badge>
        <Badge className="transition hover:bg-brand/15 hover:text-brand-text">+{rest.length}</Badge>
      </button>
      {box && createPortal(
        <div ref={card} onMouseLeave={leave}
          className={cn('fixed z-50 flex flex-wrap content-start gap-1.5 rounded-xl border bg-surface p-2 shadow-lg', pinned ? 'border-brand' : 'border-line')}
          style={{ left: box.left, top: box.top, minWidth: box.width, maxWidth: 280 }}>
          {items.map((item) => <Badge key={item} tone={tone}>{item}</Badge>)}
        </div>,
        portalRoot(trigger.current),
      )}
    </>
  );
}
