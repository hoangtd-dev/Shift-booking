import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Badge from './Badge.jsx';

const PAD = 8; // lề trong của thẻ mở rộng

/* Danh sách nhãn gọn cho bảng: chỉ hiện giá trị đầu và "+N". Rê chuột (hoặc focus bằng bàn phím) thì
   một thẻ mở rộng ngay tại vị trí đó, hiện đủ các giá trị; rời chuột / Esc thì đóng. Thẻ vẽ ngoài bảng nên không bị cắt. */
export default function BadgeList({ items, tone = 'neutral' }) {
  const trigger = useRef(null);
  const card = useRef(null);
  const [box, setBox] = useState(null); // vị trí thẻ khi đang mở

  const open = () => {
    const r = trigger.current.getBoundingClientRect();
    setBox({ left: Math.max(4, Math.min(r.left - PAD, window.innerWidth - 300)), top: Math.max(4, r.top - PAD), width: Math.max(r.width + PAD * 2, 140) });
  };
  const close = () => setBox(null);
  const leave = (ev) => { if (!card.current?.contains(ev.relatedTarget) && !trigger.current?.contains(ev.relatedTarget)) close(); };

  useEffect(() => {
    if (!box) return undefined;
    const onKey = (ev) => ev.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', close, true);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('scroll', close, true); };
  }, [box]);

  if (!items?.length) return '—';
  const [first, ...rest] = items;
  if (!rest.length) return <Badge tone={tone}>{first}</Badge>;
  return (
    <>
      <button ref={trigger} type="button" onMouseEnter={open} onMouseLeave={leave} onFocus={open} onBlur={close}
        aria-label={items.join(', ')} className="inline-flex cursor-default items-center gap-1.5 whitespace-nowrap rounded-full">
        <Badge tone={tone}>{first}</Badge>
        <Badge>+{rest.length}</Badge>
      </button>
      {box && createPortal(
        <div ref={card} onMouseLeave={leave} role="presentation"
          className="fixed z-50 flex flex-wrap content-start gap-1.5 rounded-xl border border-line bg-surface p-2 shadow-lg"
          style={{ left: box.left, top: box.top, minWidth: box.width, maxWidth: 280 }}>
          {items.map((item) => <Badge key={item} tone={tone}>{item}</Badge>)}
        </div>,
        document.body,
      )}
    </>
  );
}
