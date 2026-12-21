import React from 'react';
import { Button } from '@mui/material';
import { Download } from 'lucide-react';
import QRCode from 'react-qr-code';
import ResponsiveDialog from '../page/ResponsiveDialog';

const download = () => {
  const svg = document.getElementById('RegistrationQRCode');
  if (!svg) return;
  const svgData = new XMLSerializer().serializeToString(svg);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const img = new Image();
  img.onload = () => {
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);
    const link = document.createElement('a');
    link.download = 'Onboarding_QR.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };
  img.src = `data:image/svg+xml;base64,${btoa(svgData)}`;
};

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
