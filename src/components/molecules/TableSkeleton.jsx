import React from 'react';
import { Skeleton, useMediaQuery, useTheme } from '@mui/material';
import '../page/page.css';

const WIDTHS = ['72%', '48%', '86%', '60%', '40%', '66%'];

/**
 * Loading placeholder that matches DataList / MasterDataGrid: table rows on
 * md+, stacked cards below md. Prevents layout shift during fetches.
 *
 * @param {Object} props
 * @param {number} [props.rows=5]
 * @param {number} [props.columns=4]
 * @param {number} [props.height=44] - Row height in pixels
 * @param {boolean} [props.showHeader=true]
 * @param {Object} [props.sx] - Style overrides on the wrapper
 */
const TableSkeleton = ({ rows = 5, columns = 4, height = 44, showHeader = true, sx }) => {
  const theme = useTheme();
  const isCards = useMediaQuery(theme.breakpoints.down('md'));
  const wrapper = { border: '1px solid var(--border-color)', borderRadius: 12, background: 'var(--bg-canvas)', overflow: 'hidden', ...sx };

  if (isCards) {
    return (
      <div style={wrapper} aria-busy="true" aria-label="Loading">
        <ul className="pg-cards">
          {Array.from({ length: rows }, (_, index) => (
            <li key={index}>
              <div className="pg-card">
                <Skeleton variant="circular" width={32} height={32} />
                <div className="pg-card-main">
                  <Skeleton width={WIDTHS[index % WIDTHS.length]} height={18} />
                  <Skeleton width="40%" height={14} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div style={wrapper} aria-busy="true" aria-label="Loading">
      <table className="pg-table">
        {showHeader && (
          <thead>
            <tr>{Array.from({ length: columns }, (_, col) => <th key={col}><Skeleton width={col === 0 ? 80 : 56} height={12} /></th>)}</tr>
          </thead>
        )}
        <tbody>
          {Array.from({ length: rows }, (_, row) => (
            <tr key={row}>
              {Array.from({ length: columns }, (_, col) => (
                <td key={col} style={{ height }}><Skeleton width={WIDTHS[(row + col) % WIDTHS.length]} height={16} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TableSkeleton;
