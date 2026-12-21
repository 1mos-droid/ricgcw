import React from 'react';
import { format } from 'date-fns';
import { Skeleton } from '@mui/material';
import { HandCoins, Link2 } from 'lucide-react';
import Section from '../page/Section';
import EmptyState from '../page/EmptyState';
import { safeParseDate } from '../../utils/dateUtils';
import { formatMoney } from './dashboardMetrics';
import './dashboard.css';

/**
 * The member's own recent gifts. When the login is not linked to a registry
 * record yet, explains how to get it linked instead.
 */
export default function MemberGivingCard({ transactions, loading, linked, email, limit = 5 }) {
  const items = [...(transactions || [])]
    .sort((a, b) => safeParseDate(b.date) - safeParseDate(a.date))
    .slice(0, limit);

  return (
    <Section title="My giving history" description="Gifts recorded under your login" padding="none" sx={{ height: '100%' }}>
      {loading ? (
        <div style={{ padding: 16 }}>{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={40} sx={{ mb: 1 }} />)}</div>
      ) : !linked ? (
        <EmptyState
          compact
          icon={Link2}
          title="Link your giving records"
          description={`Ask the church office to link ${email || 'your login'} to your member profile.`}
        />
      ) : items.length === 0 ? (
        <EmptyState compact icon={HandCoins} title="No gifts recorded yet" description="Gifts you give online or at church will appear here." />
      ) : (
        <ul className="db-list">
          {items.map((tx, index) => (
            <li key={tx.id || index} className="db-row">
              <span className="db-bubble" data-tone="success" aria-hidden="true"><HandCoins size={16} strokeWidth={1.75} /></span>
              <div className="db-row-main">
                <span className="db-row-title">{tx.description || tx.category || 'Contribution'}</span>
                <span className="db-row-meta">{format(safeParseDate(tx.date), 'd MMMM yyyy')}</span>
              </div>
              <span className="db-row-amount">{formatMoney(tx.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
