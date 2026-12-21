import React from 'react';
import { Box, Typography } from '@mui/material';
import { format } from 'date-fns';
import { CircleCheck, PenLine, ShieldCheck } from 'lucide-react';
import Section from '../page/Section';
import StatusChip from '../page/StatusChip';
import UserAvatar from '../atoms/UserAvatar';
import { safeParseDate } from '../../utils/dateUtils';
import { formatGHS } from './financeUtils';
import './finance.css';

const STATUS = {
  reconciled: { tone: 'success', label: 'Reconciled' },
  needs_signature: { tone: 'warning', label: 'Needs second signature' },
  discrepancy: { tone: 'danger', label: 'Totals don’t match' },
};

const SignatureSlot = ({ index, signer, duplicate }) => (
  <div className="fin-sig" data-filled={Boolean(signer) && !duplicate}>
    {signer ? <UserAvatar name={signer} size={32} /> : <span className="fin-sig-empty"><PenLine size={16} strokeWidth={1.75} /></span>}
    <div style={{ minWidth: 0 }}>
      <span className="fin-sig-label">Signature {index + 1}</span>
      <span className="fin-sig-name">{signer || 'Awaiting signature'}</span>
      {duplicate && <span className="fin-sig-warn">Same person as signature 1</span>}
    </div>
    {signer && !duplicate && <CircleCheck size={18} strokeWidth={1.75} className="fin-sig-check" aria-label="Signed" />}
  </div>
);

const BatchCard = ({ batch }) => {
  const status = STATUS[batch.status];
  const difference = batch.entriesSum - batch.total;
  const { tx } = batch;
  const signers = [batch.signers[0], batch.signers[1]];
  return (
    <article className="fin-batch" data-status={batch.status}>
      <header className="fin-batch-head">
        <div style={{ minWidth: 0 }}>
          <Typography variant="body2" fontWeight={600} noWrap>{tx.description || tx.bankAccount || 'Deposit batch'}</Typography>
          <Typography variant="caption" color="text.secondary" component="div">
            {format(safeParseDate(tx.auditedAt || tx.date || tx.createdAt), 'd MMM yyyy')}
            {tx.branch || tx.category ? ` · ${tx.branch || tx.category}` : ''}
            {` · ${batch.entryCount} ${batch.entryCount === 1 ? 'entry' : 'entries'}`}
          </Typography>
        </div>
        <StatusChip tone={status.tone} label={status.label} />
      </header>

      <dl className="fin-batch-figures">
        <div><dt>Batch total</dt><dd className="mono">{formatGHS(batch.total)}</dd></div>
        <div><dt>Ledger sum</dt><dd className="mono">{formatGHS(batch.entriesSum)}</dd></div>
        <div><dt>Difference</dt><dd className="mono" data-off={difference !== 0}>{difference === 0 ? 'GHC 0' : formatGHS(difference, { sign: true })}</dd></div>
      </dl>

      <div className="fin-sigs">
        {signers.map((signer, index) => (
          <SignatureSlot key={index} index={index} signer={signer} duplicate={index === 1 && signer && signer === signers[0]} />
        ))}
      </div>

      {!batch.valid && batch.reason && <p className="fin-batch-reason">{batch.reason}</p>}
    </article>
  );
};

/**
 * Dual-custody deposit batches. Pending ones (any batch that fails the
 * unchanged `validateBatchDeposit` rule) lead as "Needs your signature";
 * reconciled ones follow, most recent first.
 */
const CustodyQueue = ({ batches }) => {
  const pending = batches.filter((b) => !b.valid);
  const reconciled = batches.filter((b) => b.valid).slice(0, 4);

  if (batches.length === 0) {
    return (
      <div id="custody" className="fin-custody-note" role="note">
        <ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" />
        <span><strong>No deposit batches yet.</strong> Counted deposits and their two signatures will show here.</span>
      </div>
    );
  }

  return (
    <Section
      id="custody"
      title={pending.length ? 'Needs your signature' : 'Deposit batches'}
      description="Two different people sign every deposit, and the counted entries must match the batch total."
      actions={pending.length
        ? <StatusChip tone="warning" label={`${pending.length} pending`} />
        : <StatusChip tone="success" icon={ShieldCheck} label="All signed" />}
      className={pending.length ? 'fin-custody fin-custody-pending' : 'fin-custody'}
    >
      <div className="fin-batches">
        {pending.map((batch) => <BatchCard key={batch.id} batch={batch} />)}
        {reconciled.length > 0 && pending.length > 0 && <h3 className="fin-batches-sub">Recently reconciled</h3>}
        {reconciled.map((batch) => <BatchCard key={batch.id} batch={batch} />)}
      </div>
    </Section>
  );
};

export default CustodyQueue;
