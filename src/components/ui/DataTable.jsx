import { Fragment, useState } from 'react';
import { cn } from '../../lib/cn.js';

/* Bảng dùng chung; trên điện thoại mỗi dòng thành một thẻ.
   columns: [{ header, cell(row), sticky?: 'left' | 'right' }] (cột sticky đứng yên khi cuộn ngang; chỉ áp dụng trên màn hình rộng), groupOf(row) để chèn dòng tiêu đề nhóm.
   expand(row): nội dung mở rộng bên dưới dòng (có nút ▸ / ▾ ở đầu dòng); trả về null thì dòng không mở được. */
const STICKY = {
  left: 'sticky left-0 z-10 shadow-[1px_0_0_var(--color-line)] max-[800px]:static max-[800px]:bg-transparent! max-[800px]:shadow-none',
  right: 'sticky right-0 z-10 shadow-[-1px_0_0_var(--color-line)] max-[800px]:static max-[800px]:bg-transparent! max-[800px]:shadow-none',
};

export default function DataTable({ columns, rows, rowKey, groupOf, expand, alignLast = true }) {
  const [open, setOpen] = useState(() => new Set());
  const toggle = (key) => setOpen((old) => { const next = new Set(old); if (!next.delete(key)) next.add(key); return next; });
  const pinned = columns.some((c) => c.sticky);
  return (
    <div className={cn('mb-4 rounded-2xl border border-line bg-surface', pinned ? 'overflow-x-auto' : 'overflow-hidden')}>
      <table className={cn('w-full border-collapse max-[800px]:block', pinned && 'min-w-max max-[800px]:min-w-0')}>
        <thead className="max-[800px]:hidden">
          <tr>
            {expand && <th className="w-10 border-b border-line max-[800px]:hidden"><span className="sr-only">Expand</span></th>}
            {columns.map((c, i) => (
              <th key={c.header} className={cn(c.sticky && [STICKY[c.sticky], 'bg-surface-3'], 'border-b border-line px-3.5 py-2.5 text-left text-[11.5px] font-semibold uppercase tracking-wide text-muted',
                alignLast && i === columns.length - 1 && 'text-right')}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="max-[800px]:block">
          {rows.map((row, index) => {
            const group = groupOf?.(row);
            const key = rowKey(row, index);
            const extra = expand?.(row);
            const isOpen = open.has(key);
            return (
              <Fragment key={key}>
                {group && group !== (index && groupOf(rows[index - 1])) && (
                  <tr className="max-[800px]:block">
                    <td colSpan={columns.length + (expand ? 1 : 0)} className="bg-brand/15 px-3.5 py-2 font-semibold text-brand-text max-[800px]:block">{group}</td>
                  </tr>
                )}
                <tr className="group border-b border-line last:border-0 hover:bg-surface-2 max-[800px]:block max-[800px]:py-2">
                  {expand && (
                    <td className="w-10 px-2 py-2.5 align-middle">
                      {extra && (
                        <button type="button" aria-expanded={isOpen} aria-label={isOpen ? 'Collapse row' : 'Expand row'} onClick={() => toggle(key)}
                          className="grid size-7 place-items-center rounded-lg text-muted hover:bg-surface-3 hover:text-ink">
                          <span aria-hidden="true" className={cn('transition-transform', isOpen && 'rotate-90')}>▸</span>
                        </button>
                      )}
                    </td>
                  )}
                  {columns.map((c, i) => (
                    <td key={c.header} className={cn(c.sticky && [STICKY[c.sticky], 'bg-surface-2 group-hover:bg-surface-3'], 'px-3.5 py-2.5 align-middle max-[800px]:flex max-[800px]:items-center max-[800px]:gap-2.5 max-[800px]:py-1 max-[800px]:text-left',
                      alignLast && i === columns.length - 1 && 'text-right')}>
                      {i > 0 && <span className="hidden w-21 flex-none text-xs text-muted max-[800px]:block">{c.header}</span>}
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
                {extra && isOpen && (
                  <tr className="border-b border-line bg-surface-2 last:border-0 max-[800px]:block">
                    <td colSpan={columns.length + 1} className="px-3.5 py-3 max-[800px]:block">{extra}</td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
