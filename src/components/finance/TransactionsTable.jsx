import React, { useMemo, useState } from 'react';
import { Box, Button, IconButton, ListItemIcon, Menu, MenuItem, Skeleton, Tooltip, Typography, useMediaQuery, useTheme } from '@mui/material';
import { format } from 'date-fns';
import { ArrowDownLeft, ArrowUpRight, FileCheck, Landmark, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import DataList from '../page/DataList';
import StatusChip from '../page/StatusChip';
import { safeParseDate } from '../../utils/dateUtils';
import { formatGHS, getTxFund, getTxTypeMeta } from './financeUtils';

const MENU_ICON = { size: 16, strokeWidth: 1.75 };

const TypeGlyph = ({ type, size = 32 }) => {
  const meta = getTxTypeMeta(type);
  const Icon = meta.direction > 0 ? ArrowDownLeft : meta.direction < 0 ? ArrowUpRight : Landmark;
  const palette = meta.direction > 0 ? 'success' : meta.direction < 0 ? 'error' : 'primary';
  return (
    <Box
      aria-hidden="true"
      sx={{
        width: size, height: size, flexShrink: 0, borderRadius: 'var(--radius-sm)', display: 'grid', placeItems: 'center',
        bgcolor: `var(--color-${palette}-soft)`, color: palette === 'primary' ? 'var(--color-primary)' : `var(--color-${palette})`,
      }}
    >
      <Icon size={16} strokeWidth={1.75} />
    </Box>
  );
};

const Amount = ({ tx }) => {
  const meta = getTxTypeMeta(tx.type);
  const amount = Number(tx.amount) || 0;
  const value = meta.direction ? meta.direction * amount : amount;
  const color = meta.direction > 0 ? 'var(--color-success-text)' : meta.direction < 0 ? 'var(--color-error-text)' : 'var(--text-primary)';
  return (
    <span className="mono" style={{ color, fontWeight: 600, whiteSpace: 'nowrap' }}>
      {formatGHS(value, { sign: meta.direction !== 0 })}
    </span>
  );
};

const RowActions = ({ tx, onEdit, onDelete }) => {
  const [anchor, setAnchor] = useState(null);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.25 }}>
      {tx.receiptUrl && (
        <Tooltip title="View receipt">
          <IconButton size="small" component="a" href={tx.receiptUrl} target="_blank" rel="noopener noreferrer" aria-label="View receipt" sx={{ color: 'var(--color-success)' }}>
            <FileCheck size={18} strokeWidth={1.75} />
          </IconButton>
        </Tooltip>
      )}
      <IconButton size="small" aria-label={`Actions for ${tx.description || 'transaction'}`} aria-haspopup="menu" onClick={(e) => setAnchor(e.currentTarget)}>
        <MoreHorizontal size={18} strokeWidth={1.75} />
      </IconButton>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <MenuItem onClick={() => { setAnchor(null); onEdit(tx); }}>
          <ListItemIcon><Pencil {...MENU_ICON} /></ListItemIcon>
          <Typography variant="body2">Edit</Typography>
        </MenuItem>
        <MenuItem onClick={() => { setAnchor(null); onDelete(tx.id); }} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}><Trash2 {...MENU_ICON} /></ListItemIcon>
          <Typography variant="body2">Delete</Typography>
        </MenuItem>
      </Menu>
    </Box>
  );
};

const PAGE_SIZE = 50;

/** Phone ledger row: glyph, description over "Branch · date", amount and a menu. */
const MobileRows = ({ rows, loading, onEdit, onDelete, empty }) => {
  const [visible, setVisible] = useState(PAGE_SIZE);
  if (loading) {
    return (
      <ul className="fin-tx-list" aria-busy="true" aria-label="Transactions">
        {Array.from({ length: 5 }, (_, index) => (
          <li key={index} className="fin-tx-row">
            <Skeleton variant="rounded" width={36} height={36} />
            <div className="fin-tx-text"><Skeleton width="60%" height={16} /><Skeleton width="40%" height={14} /></div>
          </li>
        ))}
      </ul>
    );
  }
  if (rows.length === 0) return empty;
  const shown = rows.slice(0, visible);
  return (
    <>
      <ul className="fin-tx-list" aria-label="Transactions">
        {shown.map((tx) => (
          <li key={tx.id} className="fin-tx-row">
            <TypeGlyph type={tx.type} size={36} />
            <div className="fin-tx-text">
              <strong>{tx.description || 'Untitled'}</strong>
              <span>{[tx.category, format(safeParseDate(tx.date), 'd MMM yyyy')].filter(Boolean).join(' · ')}</span>
            </div>
            <Amount tx={tx} />
            <RowActions tx={tx} onEdit={onEdit} onDelete={onDelete} />
          </li>
        ))}
      </ul>
      {rows.length > shown.length && (
        <div className="pg-more">
          <Button size="small" variant="outlined" onClick={() => setVisible((count) => count + PAGE_SIZE)}>Show {Math.min(rows.length - shown.length, PAGE_SIZE)} more</Button>
        </div>
      )}
    </>
  );
};

/**
 * The transactions ledger: table on desktop, an iOS style list on phones.
 */
const TransactionsTable = ({ rows, loading, onEdit, onDelete, empty }) => {
  const theme = useTheme();
  const isCompact = useMediaQuery(theme.breakpoints.down('md'));
  const columns = useMemo(() => [
    {
      key: 'description',
      label: 'Transaction',
      render: (tx) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
          <TypeGlyph type={tx.type} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={600} noWrap sx={{ maxWidth: 360 }}>{tx.description || 'Untitled'}</Typography>
            {(tx.memberName || tx.isDigital) && (
              <Typography variant="caption" color="text.secondary" noWrap component="div">
                {[tx.memberName, tx.isDigital ? 'Digital giving' : null].filter(Boolean).join(' · ')}
              </Typography>
            )}
          </Box>
        </Box>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      mobile: 'hidden',
      render: (tx) => {
        const meta = getTxTypeMeta(tx.type);
        return <StatusChip tone={meta.tone} label={meta.label} />;
      },
    },
    { key: 'fund', label: 'Fund', hideBelow: 'lg', mobile: 'hidden', render: (tx) => getTxFund(tx) || <span style={{ color: 'var(--text-tertiary)' }}>—</span> },
    { key: 'category', label: 'Branch', render: (tx) => tx.category || '—' },
    { key: 'date', label: 'Date', render: (tx) => <span className="mono" style={{ color: 'var(--text-secondary)' }}>{format(safeParseDate(tx.date), 'd MMM yyyy')}</span> },
    { key: 'amount', label: 'Amount', align: 'right', mobile: 'subtitle', render: (tx) => <Amount tx={tx} /> },
  ], []);

  if (isCompact) return <MobileRows rows={rows} loading={loading} onEdit={onEdit} onDelete={onDelete} empty={empty} />;

  return (
    <DataList
      ariaLabel="Transactions"
      columns={columns}
      rows={rows}
      loading={loading}
      pageSize={PAGE_SIZE}
      empty={empty}
      rowActions={(tx) => <RowActions tx={tx} onEdit={onEdit} onDelete={onDelete} />}
    />
  );
};

export default TransactionsTable;
