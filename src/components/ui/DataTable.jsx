import { Fragment } from 'react';
import { cn } from '../../lib/cn.js';

/* Bảng dùng chung; trên điện thoại mỗi dòng thành một thẻ.
   columns: [{ header, cell(row) }], groupOf(row) để chèn dòng tiêu đề nhóm. */
export default function DataTable({ columns, rows, rowKey, groupOf, alignLast = true }) {
  return (
    <div className="mb-4 overflow-hidden rounded-2xl border border-line bg-surface">
      <table className="w-full border-collapse max-[800px]:block">
        <thead className="max-[800px]:hidden">
          <tr>
            {columns.map((c, i) => (
              <th key={c.header} className={cn('border-b border-line px-3.5 py-2.5 text-left text-[11.5px] font-semibold uppercase tracking-wide text-muted',
                alignLast && i === columns.length - 1 && 'text-right')}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="max-[800px]:block">
          {rows.map((row, index) => {
            const group = groupOf?.(row);
            return (
              <Fragment key={rowKey(row, index)}>
                {group && group !== (index && groupOf(rows[index - 1])) && (
                  <tr className="max-[800px]:block">
                    <td colSpan={columns.length} className="bg-brand/15 px-3.5 py-2 font-semibold text-brand-text max-[800px]:block">{group}</td>
                  </tr>
                )}
                <tr className="border-b border-line last:border-0 hover:bg-surface-2 max-[800px]:block max-[800px]:py-2">
                  {columns.map((c, i) => (
                    <td key={c.header} className={cn('px-3.5 py-2.5 align-middle max-[800px]:flex max-[800px]:items-center max-[800px]:gap-2.5 max-[800px]:py-1 max-[800px]:text-left',
                      alignLast && i === columns.length - 1 && 'text-right')}>
                      {i > 0 && <span className="hidden w-21 flex-none text-xs text-muted max-[800px]:block">{c.header}</span>}
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
