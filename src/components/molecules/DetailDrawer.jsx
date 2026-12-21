import React from 'react';
import { Drawer, IconButton, useMediaQuery, useTheme } from '@mui/material';
import { X } from 'lucide-react';

/**
 * Side panel for record details (right drawer on sm+, bottom sheet on phones).
 */
const DetailDrawer = ({ open, onClose, title, subtitle, children, actions, width = 420 }) => {
  const theme = useTheme();
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Drawer
      anchor={isPhone ? 'bottom' : 'right'}
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: isPhone
          ? { maxHeight: '92dvh' }
          : { width, m: 1, height: 'calc(100% - 16px)', borderRadius: '14px', border: '1px solid var(--border-color)' },
      }}
    >
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <div style={{ padding: '18px 16px 14px 20px', display: 'flex', gap: 12, alignItems: 'flex-start', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 2 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em' }}>{title}</h2>
            {subtitle && <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{subtitle}</span>}
          </div>
          <IconButton size="small" aria-label="Close details" onClick={onClose}>
            <X size={18} strokeWidth={1.75} />
          </IconButton>
        </div>
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 20 }}>{children}</div>
        {actions && (
          <div style={{ padding: '12px 20px calc(12px + env(safe-area-inset-bottom))', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
            {actions}
          </div>
        )}
      </div>
    </Drawer>
  );
};

export default DetailDrawer;
