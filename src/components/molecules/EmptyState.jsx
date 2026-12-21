import React from 'react';
import { Button } from '@mui/material';
import { Plus } from 'lucide-react';
import PageEmptyState from '../page/EmptyState';

/**
 * Legacy EmptyState API (icon element, actionLabel/onAction) rendered with the
 * shared page EmptyState. New code should import components/page/EmptyState.
 *
 * @param {Object} props
 * @param {React.ReactNode} [props.icon] - Lucide icon element or component
 * @param {string} [props.title='No records found']
 * @param {string} [props.description]
 * @param {string} [props.actionLabel] - Label for the primary action
 * @param {Function} [props.onAction]
 * @param {React.ReactNode} [props.actionIcon] - Defaults to Plus
 * @param {React.ReactNode} [props.action] - Custom action node (overrides actionLabel)
 * @param {boolean} [props.compact]
 * @param {Object} [props.sx]
 */
const EmptyState = ({
  icon,
  title = 'No records found',
  description = 'Nothing to show yet. Try adjusting your filters or add a new record.',
  actionLabel,
  onAction,
  actionIcon,
  action,
  compact = false,
  sx,
}) => (
  <PageEmptyState
    icon={icon}
    title={title}
    description={description}
    compact={compact}
    sx={{ border: '1px dashed var(--border-color)', borderRadius: '12px', bgcolor: 'var(--bg-canvas)', ...sx }}
    action={action || (actionLabel && onAction ? (
      <Button variant="contained" startIcon={actionIcon || <Plus size={16} />} onClick={onAction}>{actionLabel}</Button>
    ) : undefined)}
  />
);

export default EmptyState;
