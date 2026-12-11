import { cn } from '../../lib/cn.js';

const KINDS = {
  shift: 'chip-shift border-brand/35 bg-brand/15 text-brand-text',
  travel: 'chip-shift border-travel/35 bg-travel/15 text-travel',
  free: 'border-ok/20 bg-ok/10 text-ok',
  leave: 'border-bad/30 bg-bad/10 text-bad',
  personal: 'border-warn/30 bg-warn/10 text-warn',
};

export default function Chip({ kind, cancelled, center, title, detail, tip }) {
  return (
    <div title={tip} className={cn('flex min-w-0 flex-1 flex-col whitespace-normal rounded-[9px] border px-2.5 py-1.5 text-xs [overflow-wrap:anywhere]',
      KINDS[kind], cancelled && 'line-through opacity-55', center && 'text-center')}>
      <strong>{title}</strong>
      {detail && <span>{detail}</span>}
    </div>
  );
}
