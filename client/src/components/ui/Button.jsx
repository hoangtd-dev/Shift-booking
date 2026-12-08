import { cn } from '../../lib/cn.js';

const VARIANTS = {
  default: 'bg-surface-2 border-line hover:bg-surface-3 hover:border-line-strong',
  primary: 'min-w-27 bg-brand border-transparent text-white font-semibold shadow-lg shadow-brand/30 hover:bg-brand-hover max-[800px]:basis-full',
  danger: 'bg-surface-2 border-line text-bad hover:bg-bad/10 hover:border-bad/40',
  success: 'bg-surface-2 border-ok/45 text-ok hover:bg-ok/10',
  ghost: 'border-transparent text-muted hover:text-ink hover:bg-surface-2',
};
const SIZES = { md: 'min-h-10.5 px-4 py-2', sm: 'min-h-7 px-2.5 py-0.5 text-xs', icon: 'h-7 w-8' };

export const buttonClass = (variant = 'default', size = 'md') => cn(
  'inline-flex items-center justify-center rounded-[10px] border font-medium transition active:translate-y-px disabled:opacity-50',
  VARIANTS[variant], SIZES[size],
);

export default function Button({ variant, size, className, type = 'button', ...props }) {
  return <button type={type} className={cn(buttonClass(variant, size), className)} {...props} />;
}
