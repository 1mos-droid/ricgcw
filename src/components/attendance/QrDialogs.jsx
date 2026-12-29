import React from 'react';
import { Button } from '@mui/material';
import { ChevronRight, Download } from 'lucide-react';
import QRCode from 'react-qr-code';
import { format } from 'date-fns';
import ResponsiveDialog from '../page/ResponsiveDialog';
import WelcomeQrCard from '../visitors/WelcomeQrCard';
import { safeParseDate } from '../../utils/dateUtils';
import { saveQrImage } from '../../utils/qrImage';
import './attendance.css';

/** Public self check-in link for one service. */
export const getCheckInUrl = (date, branch) => `${window.location.origin}/checkin?date=${date}&branch=${branch || 'All'}`;

const prettyDate = (date) => {
  try {
    return format(safeParseDate(date), 'EEEE d MMMM');
  } catch {
    return date;
  }
};

const downloadServiceQRCode = (date, branch) => saveQrImage('ServiceQRCode', {
  title: 'Scan to check in',
  note: `${prettyDate(date)}, ${branch || 'all branches'}`,
  fileName: `Service_QR_${date}.png`,
});

/** Large member self check-in QR for the selected service, with PNG download. */
export const ServiceQrDialog = ({ open, onClose, date, branch }) => (
  <ResponsiveDialog
    open={open}
    onClose={onClose}
    title="Member self check-in"
    description={`${prettyDate(date)} · ${branch || 'All branches'}. Members scan this and tap their name.`}
    actions={(
      <>
        <Button variant="outlined" onClick={onClose}>Close</Button>
        <Button variant="contained" startIcon={<Download size={18} strokeWidth={1.75} />} onClick={() => downloadServiceQRCode(date, branch)}>
          Download PNG
        </Button>
      </>
    )}
  >
    <div className="wq">
      <div className="wq-code">
        <QRCode id="ServiceQRCode" value={getCheckInUrl(date, branch)} size={240} level="H" />
      </div>
      <p className="wq-url">{getCheckInUrl(date, branch).replace(/^https?:\/\//, '')}</p>
    </div>
  </ResponsiveDialog>
);

/** Large visitor connect-card QR. */
export const WelcomeQrDialog = ({ open, onClose }) => (
  <ResponsiveDialog
    open={open}
    onClose={onClose}
    title="Visitor connect card"
    description="Visitors who would like follow-up scan this on their own phone. Nothing is added to the member list."
  >
    <WelcomeQrCard size={240} title="" description="" variant="plain" />
  </ResponsiveDialog>
);

/** Desktop rail tiles that open the two QR dialogs. */
export const QrTiles = ({ date, branch, onOpenCheckIn, onOpenWelcome }) => (
  <section className="att-rail-qr" aria-label="QR codes">
    <div className="att-qr-tiles">
      <button type="button" className="att-qr-tile" onClick={onOpenCheckIn}>
        <span className="att-qr-thumb"><QRCode value={getCheckInUrl(date, branch)} size={56} level="L" /></span>
        <span className="att-qr-text">
          <strong>Member self check-in</strong>
          <span>Members find their name on their phone.</span>
        </span>
        <ChevronRight size={18} strokeWidth={1.75} aria-hidden />
      </button>
      <button type="button" className="att-qr-tile" onClick={onOpenWelcome}>
        <span className="att-qr-thumb"><QRCode value={`${window.location.origin}/welcome`} size={56} level="L" /></span>
        <span className="att-qr-text">
          <strong>Visitor connect card</strong>
          <span>Opt-in follow-up. Kept apart from members.</span>
        </span>
        <ChevronRight size={18} strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  </section>
);
