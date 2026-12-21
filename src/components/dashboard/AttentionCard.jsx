import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Vault, AlertTriangle, CheckCircle2 } from 'lucide-react';
import Section from '../page/Section';
import StatusChip from '../page/StatusChip';
import { formatMoney } from './dashboardMetrics';
import './dashboard.css';

const Figure = ({ value, label }) => (
  <span className="db-figure">
    <span className="db-figure-value">{value}</span>
    <span className="db-figure-label">{label}</span>
  </span>
);

/**
 * Operations checks that may need a person: the dual-custody deposit audit
 * (two distinct signatures and reconciled totals) and children's check-in
 * safety at the latest service.
 */
export default function AttentionCard({ audit, safety }) {
  const needsAudit = !audit.isValid;
  const hasAlerts = safety.allergyAlerts > 0;
  const openItems = Number(needsAudit) + Number(hasAlerts);

  return (
    <Section
      title="Needs attention"
      description={openItems ? `${openItems} open item${openItems > 1 ? 's' : ''}` : 'All clear'}
      padding="none"
      sx={{ height: '100%' }}
    >
      <div className="db-checks">
        <div className="db-check">
          <span className="db-bubble" data-tone={needsAudit ? 'warning' : 'success'} aria-hidden="true">
            {needsAudit ? <Vault size={16} strokeWidth={1.75} /> : <CheckCircle2 size={16} strokeWidth={1.75} />}
          </span>
          <div className="db-check-body">
            <span className="db-check-title">
              Deposit audit
              <StatusChip tone={needsAudit ? 'warning' : 'success'} label={needsAudit ? `${audit.signatures.length}/2 signed` : 'Reconciled'} />
            </span>
            <span className="db-check-text">
              {needsAudit ? audit.reason : 'All batches are reconciled and dual-signed.'}
            </span>
            {needsAudit && (
              <span className="db-figures">
                <Figure value={audit.batchId} label="Batch" />
                <Figure value={formatMoney(audit.total)} label="Total" />
              </span>
            )}
            {needsAudit && <Link className="db-link" to="/financials">Review in Financials</Link>}
          </div>
        </div>

        <div className="db-check">
          <span className="db-bubble" data-tone={hasAlerts ? 'danger' : 'brand'} aria-hidden="true">
            {hasAlerts ? <AlertTriangle size={16} strokeWidth={1.75} /> : <ShieldCheck size={16} strokeWidth={1.75} />}
          </span>
          <div className="db-check-body">
            <span className="db-check-title">
              Child safety check-ins
              <StatusChip tone={hasAlerts ? 'danger' : 'success'} label={hasAlerts ? `${safety.allergyAlerts} alert${safety.allergyAlerts > 1 ? 's' : ''}` : 'Secure'} />
            </span>
            <span className="db-check-text">Children checked in at the latest service, with guardian pairing tokens.</span>
            <span className="db-figures">
              <Figure value={safety.checkedInCount} label="Checked in" />
              <Figure value={safety.activeTokenCount} label="Active tokens" />
              <Figure value={safety.allergyAlerts} label="Allergy notes" />
            </span>
          </div>
        </div>
      </div>
    </Section>
  );
}
