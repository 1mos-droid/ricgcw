import React from 'react';
import { Box } from '@mui/material';
import { Inbox } from 'lucide-react';
import './page.css';

const renderIcon = (icon) => {
  if (React.isValidElement(icon)) return icon;
  const Icon = icon || Inbox;
  return <Icon size={22} strokeWidth={1.75} aria-hidden="true" />;
};

/**
 * Zero-data state: icon, title, one line and an optional action node.
 * `icon` is a lucide component (an element also works).
 */
export default function EmptyState({ icon, title, description, action, compact = false, className = '', sx }) {
  return (
    <Box className={`pg-empty ${className}`.trim()} data-compact={compact} sx={sx}>
      <div className="pg-empty-icon">{renderIcon(icon)}</div>
      {title && <p className="pg-empty-title">{title}</p>}
      {description && <p className="pg-empty-description">{description}</p>}
      {action && <div className="pg-empty-action">{action}</div>}
    </Box>
  );
}
