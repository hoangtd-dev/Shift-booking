import { cn } from '../../lib/cn.js';

export default function Card({ className, title, children }) {
  return (
    <div className={cn('mb-4 rounded-2xl border border-line bg-surface p-5 shadow-xl shadow-black/30 max-[800px]:p-3.5', className)}>
      {title && <h2 className="mb-2.5">{title}</h2>}
      {children}
    </div>
  );
}

export const Empty = ({ children }) => <Card className="text-muted">{children}</Card>;
export const CardGrid = ({ children }) => (
  <div className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3.5 *:mb-0">{children}</div>
);
