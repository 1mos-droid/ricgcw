import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Skeleton, useMediaQuery, useTheme } from '@mui/material';
import { ChevronRight } from 'lucide-react';
import EmptyState from './EmptyState';
import './page.css';

const cellValue = (column, row) => (column.render ? column.render(row) : row?.[column.key] ?? '—');
const alignClass = (align) => (align === 'right' ? 'pg-align-right' : align === 'center' ? 'pg-align-center' : undefined);
const hideClass = (hideBelow) => (hideBelow === 'lg' ? 'pg-hide-lg' : hideBelow === 'md' ? 'pg-hide-md' : undefined);
const stop = (event) => event.stopPropagation();

// Only scroll horizontally when the table really overflows; otherwise leave
// overflow visible so the sticky header can stick to the page canvas.
const useOverflow = (ref, deps) => {
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const check = () => setOverflow(node.scrollWidth > node.clientWidth + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(node);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return overflow;
};

const keyActivate = (handler) => (event) => {
  if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    handler();
  }
};

/**
 * Responsive record list: a table on md+ and a stacked card list below md.
 * Columns: { key, label, render?(row), align?, width?, hideBelow?, mobile? }.
 * mobile: 'title' | 'subtitle' | 'meta' | 'hidden' (default: first column is
 * the title, the rest are meta). Renders `pageSize` rows, then "Show more".
 */
export default function DataList({
  columns = [],
  rows = [],
  getRowId = (row) => row.id,
  loading = false,
  onRowClick,
  rowActions,
  empty,
  dense = false,
  pageSize = 100,
  skeletonRows = 6,
  ariaLabel = 'Records',
  className = '',
}) {
  const theme = useTheme();
  const isCards = useMediaQuery(theme.breakpoints.down('md'));
  const [visible, setVisible] = useState(pageSize);
  const wrapRef = useRef(null);
  const overflow = useOverflow(wrapRef, [isCards, columns.length, rows.length, loading]);

  const mobileRoles = useMemo(() => {
    const roles = columns.map((column, index) => column.mobile || (index === 0 ? 'title' : 'meta'));
    if (!roles.includes('title')) {
      const firstVisible = roles.findIndex((role) => role !== 'hidden');
      if (firstVisible !== -1) roles[firstVisible] = 'title';
    }
    return roles;
  }, [columns]);

  const shown = pageSize > 0 ? rows.slice(0, visible) : rows;
  const remaining = rows.length - shown.length;

  if (!loading && rows.length === 0) {
    return empty ?? <EmptyState compact title="Nothing here yet" description="Records will appear here once they are added." />;
  }

  const more = remaining > 0 && (
    <div className="pg-more">
      <Button size="small" variant="outlined" onClick={() => setVisible((count) => count + pageSize)}>
        Show {Math.min(remaining, pageSize)} more
      </Button>
    </div>
  );

  if (isCards) {
    return (
      <div className={className}>
        <ul className="pg-cards" aria-label={ariaLabel} aria-busy={loading || undefined}>
          {loading
            ? Array.from({ length: Math.min(skeletonRows, 5) }, (_, index) => (
              <li key={`sk-${index}`}>
                <div className="pg-card">
                  <div className="pg-card-main">
                    <Skeleton width="60%" height={20} />
                    <Skeleton width="40%" height={16} />
                  </div>
                </div>
              </li>
            ))
            : shown.map((row) => {
              const id = getRowId(row);
              const pick = (role) => columns.filter((_, index) => mobileRoles[index] === role);
              const [titleCol] = pick('title');
              const subtitleCols = pick('subtitle');
              const metaCols = pick('meta');
              const open = onRowClick ? () => onRowClick(row) : undefined;
              return (
                <li key={id}>
                  <div
                    className="pg-card"
                    data-clickable={Boolean(open)}
                    role={open ? 'button' : undefined}
                    tabIndex={open ? 0 : undefined}
                    onClick={open}
                    onKeyDown={open ? keyActivate(open) : undefined}
                  >
                    <div className="pg-card-main">
                      {titleCol && <div className="pg-card-title">{cellValue(titleCol, row)}</div>}
                      {subtitleCols.map((column) => <div className="pg-card-subtitle" key={column.key}>{cellValue(column, row)}</div>)}
                      {metaCols.length > 0 && (
                        <div className="pg-card-meta">
                          {metaCols.map((column) => (
                            <span key={column.key}>{column.label && <b>{column.label}</b>}{cellValue(column, row)}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    {rowActions && <div className="pg-card-side" onClick={stop} onKeyDown={stop}>{rowActions(row)}</div>}
                    {open && !rowActions && <ChevronRight className="pg-card-chevron" size={18} strokeWidth={1.75} aria-hidden="true" />}
                  </div>
                </li>
              );
            })}
        </ul>
        {!loading && more}
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="pg-table-wrap" ref={wrapRef} data-overflow={overflow}>
        <table className="pg-table" data-dense={dense} aria-label={ariaLabel} aria-busy={loading || undefined}>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" className={[alignClass(column.align), hideClass(column.hideBelow)].filter(Boolean).join(' ') || undefined} style={column.width ? { width: column.width } : undefined}>
                  {column.label}
                </th>
              ))}
              {rowActions && <th scope="col" className="pg-actions-cell"><span className="visually-hidden">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: skeletonRows }, (_, index) => (
                <tr key={`sk-${index}`}>
                  {columns.map((column, colIndex) => (
                    <td key={column.key} className={hideClass(column.hideBelow)}>
                      <Skeleton width={colIndex === 0 ? '70%' : '50%'} height={18} />
                    </td>
                  ))}
                  {rowActions && <td />}
                </tr>
              ))
              : shown.map((row) => {
                const id = getRowId(row);
                const open = onRowClick ? () => onRowClick(row) : undefined;
                return (
                  <tr
                    key={id}
                    data-clickable={Boolean(open)}
                    tabIndex={open ? 0 : undefined}
                    onClick={open}
                    onKeyDown={open ? keyActivate(open) : undefined}
                  >
                    {columns.map((column) => (
                      <td key={column.key} className={[alignClass(column.align), hideClass(column.hideBelow)].filter(Boolean).join(' ') || undefined}>
                        {cellValue(column, row)}
                      </td>
                    ))}
                    {rowActions && <td className="pg-actions-cell" onClick={stop} onKeyDown={stop}>{rowActions(row)}</td>}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
      {!loading && more}
    </div>
  );
}
