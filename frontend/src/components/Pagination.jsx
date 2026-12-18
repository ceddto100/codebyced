import React from 'react';

// Builds a compact list of page numbers, e.g. [1, '…', 4, 5, 6, '…', 12].
const getPageItems = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) items.push('start-ellipsis');
  for (let i = start; i <= end; i += 1) items.push(i);
  if (end < total - 1) items.push('end-ellipsis');
  items.push(total);
  return items;
};

const Pagination = ({ page, totalPages, total, pageSize, onPageChange, itemLabel = 'items' }) => {
  if (!totalPages || totalPages <= 1) {
    return total ? <p className="text-sm text-gray-500 mt-4">{total} {itemLabel}</p> : null;
  }

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const baseBtn = 'min-w-[2.25rem] px-3 py-1.5 rounded-lg text-sm transition-colors';

  return (
    <nav className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6" aria-label="Pagination">
      <p className="text-sm text-gray-500">
        Showing {from}–{to} of {total} {itemLabel}
      </p>
      <div className="flex items-center gap-1 flex-wrap justify-center">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className={`${baseBtn} text-gray-300 hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent`}
        >
          &larr; Prev
        </button>
        {getPageItems(page, totalPages).map((item) => (
          typeof item === 'number' ? (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === page ? 'page' : undefined}
              className={`${baseBtn} ${item === page ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-gray-300 hover:bg-gray-800'}`}
            >
              {item}
            </button>
          ) : (
            <span key={item} className="px-2 text-gray-500">…</span>
          )
        ))}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className={`${baseBtn} text-gray-300 hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent`}
        >
          Next &rarr;
        </button>
      </div>
    </nav>
  );
};

export default Pagination;
