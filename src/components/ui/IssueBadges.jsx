import { cn } from '../../lib/cn.js';

/* Hai số tách riêng: breach (đỏ) và check (vàng). Số 0 thì không hiện. */
export default function IssueBadges({ breach, check, unit = '', className }) {
  const badge = (n, color, name) => n > 0 && (
    <span title={`${n} ${name}${unit && ` ${unit}`}`} aria-label={`${n} ${name}${unit && ` ${unit}`}`}
      className={cn('inline-block min-w-4.5 rounded-full px-1 text-center text-[11px] leading-4.5 font-bold text-white', color)}>{n}</span>
  );
  return <span className={cn('inline-flex items-center gap-1', className)}>{badge(breach, 'bg-bad', 'breach')}{badge(check, 'bg-warn', 'check')}</span>;
}
