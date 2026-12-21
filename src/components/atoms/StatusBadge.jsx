import React from 'react';
import StatusChip from '../page/StatusChip';

const TONES = {
  active: 'success', success: 'success', paid: 'success', approved: 'success', completed: 'success',
  pending: 'warning', warning: 'warning', awaiting: 'warning',
  error: 'danger', unpaid: 'danger', inactive: 'neutral', rejected: 'danger', failed: 'danger',
  info: 'info', new: 'brand',
};

/**
 * Legacy status badge; maps a free-form status string to a StatusChip tone.
 */
const StatusBadge = ({ label, status = 'default', className }) => (
  <StatusChip tone={TONES[String(status).toLowerCase()] || 'neutral'} label={label} className={className} />
);

export default StatusBadge;
