import React from 'react';
import { Dialog, Drawer, IconButton, useMediaQuery, useTheme } from '@mui/material';
import { X } from 'lucide-react';
import './page.css';

/**
 * Centred dialog on sm+ and a bottom sheet on phones. Pass footer buttons in
 * `actions` (primary last); they stretch to full width on the sheet.
 * `fullScreenOnMobile` turns the phone sheet into a full-height sheet for long forms.
 */
export default function ResponsiveDialog({
  open,
  onClose,
  title,
  description,
  actions,
  maxWidth = 'sm',
  children,
  fullScreenOnMobile = false,
  disableClose = false,
  PaperProps,
}) {
  const theme = useTheme();
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'));
  const titleId = React.useId();
  const descriptionId = React.useId();
  const handleClose = disableClose ? undefined : onClose;

  const content = (
    <>
      {(title || !disableClose) && (
        <div className="pg-dialog-head">
          <div className="pg-dialog-head-text">
            {title && <h2 className="pg-dialog-title" id={titleId}>{title}</h2>}
            {description && <p className="pg-dialog-description" id={descriptionId}>{description}</p>}
          </div>
          {!disableClose && (
            <IconButton size="small" aria-label="Close" onClick={onClose}>
              <X size={18} strokeWidth={1.75} />
            </IconButton>
          )}
        </div>
      )}
      <div className="pg-dialog-body">{children}</div>
      {actions && <div className="pg-dialog-actions">{actions}</div>}
    </>
  );

  const labelling = {
    'aria-labelledby': title ? titleId : undefined,
    'aria-describedby': description ? descriptionId : undefined,
  };

  if (isPhone) {
    return (
      <Drawer
        anchor="bottom"
        open={open}
        onClose={handleClose}
        PaperProps={{
          ...PaperProps,
          role: 'dialog',
          'aria-modal': true,
          ...labelling,
          className: 'pg-sheet',
          sx: { height: fullScreenOnMobile ? '92dvh' : 'auto', ...PaperProps?.sx },
        }}
      >
        <div className="pg-sheet-grabber" aria-hidden="true" />
        {content}
      </Drawer>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth={maxWidth}
      fullWidth
      scroll="paper"
      {...labelling}
      PaperProps={{ ...PaperProps, sx: { display: 'flex', flexDirection: 'column', ...PaperProps?.sx } }}
    >
      {content}
    </Dialog>
  );
}
