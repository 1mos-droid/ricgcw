import React from 'react';
import { Button } from '@mui/material';
import { Download } from 'lucide-react';
import QRCode from 'react-qr-code';
import ResponsiveDialog from '../page/ResponsiveDialog';
import { saveQrImage } from '../../utils/qrImage';

const download = () => saveQrImage('RegistrationQRCode', {
  title: 'Scan to join',
  note: `${window.location.host}/join`,
  fileName: 'Onboarding_QR.png',
});

/** QR code that opens the public /join registration form. */
export default function JoinQrDialog({ open, onClose }) {
  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      title="Join QR code"
      description="New members scan this to add their own details to the directory."
      actions={(
        <>
          <Button variant="outlined" onClick={onClose}>Close</Button>
          <Button variant="contained" startIcon={<Download size={18} strokeWidth={1.75} />} onClick={download}>Download</Button>
        </>
      )}
    >
      <div style={{ display: 'grid', justifyItems: 'center', gap: 12, padding: '8px 0' }}>
        <div style={{ padding: 16, background: '#ffffff', borderRadius: 12, border: '1px solid var(--border-color)', lineHeight: 0 }}>
          <QRCode id="RegistrationQRCode" value={`${window.location.origin}/join`} size={220} level="H" />
        </div>
        <span className="md-mono" style={{ color: 'var(--text-secondary)' }}>{window.location.host}/join</span>
      </div>
    </ResponsiveDialog>
  );
}
