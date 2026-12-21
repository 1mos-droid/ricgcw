import React from 'react';
import { Button } from '@mui/material';
import { AlertTriangle, HelpCircle } from 'lucide-react';
import ResponsiveDialog from './page/ResponsiveDialog';

const ConfirmationDialog = ({
  open,
  title,
  message,
  onConfirm,
  onClose,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  severity = 'error',
}) => {
  const isDanger = severity === 'error';
  const Icon = isDanger ? AlertTriangle : HelpCircle;
  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      actions={(
        <>
          <Button variant="outlined" onClick={onClose}>{cancelText}</Button>
          <Button
            variant="contained"
            color={isDanger ? 'error' : 'primary'}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmText}
          </Button>
        </>
      )}
    >
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', paddingTop: 4 }}>
        <span
          style={{
            width: 40, height: 40, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: 12,
            background: isDanger ? 'var(--color-error-soft)' : 'var(--color-primary-soft)',
            color: isDanger ? 'var(--color-error-text)' : 'var(--color-primary)',
          }}
          aria-hidden="true"
        >
          <Icon size={20} strokeWidth={1.75} />
        </span>
        <div style={{ display: 'grid', gap: 6, minWidth: 0 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em' }}>{title}</h2>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: 'var(--text-secondary)' }}>{message}</p>
        </div>
      </div>
    </ResponsiveDialog>
  );
};

export default ConfirmationDialog;
