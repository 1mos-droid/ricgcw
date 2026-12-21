import React from 'react';
import { Button } from '@mui/material';
import { CalendarDays, Camera, HeartHandshake, MapPin, QrCode, X } from 'lucide-react';
import './attendance.css';

const ICON = { size: 18, strokeWidth: 1.75, 'aria-hidden': true };

export const BRANCHES = ['Langma', 'Mallam', 'Kokrobitey', 'Diaspora'];

/**
 * Top bar of the attendance command centre: which service (date + branch)
 * is being counted, plus the scanner and QR shortcuts.
 *
 * @param {object} props
 * @param {string} props.date - YYYY-MM-DD.
 * @param {(date: string) => void} props.onDateChange
 * @param {string} props.today - YYYY-MM-DD for the "Today" shortcut.
 * @param {string} props.branch - '' means all branches.
 * @param {(branch: string) => void} props.onBranchChange
 * @param {boolean} [props.branchLocked] - Branch-restricted staff cannot change it.
 * @param {boolean} props.scanning
 * @param {() => void} props.onToggleScan
 * @param {() => void} props.onShowCheckInQr
 * @param {() => void} props.onShowWelcomeQr
 */
const ServiceBar = ({
  date,
  onDateChange,
  today,
  branch,
  onBranchChange,
  branchLocked = false,
  scanning,
  onToggleScan,
  onShowCheckInQr,
  onShowWelcomeQr,
}) => (
  <div className="att-service-bar no-print" role="group" aria-label="Service">
    <label className="att-field att-field-date">
      <CalendarDays {...ICON} />
      <span className="visually-hidden">Service date</span>
      <input type="date" value={date} max="2100-12-31" onChange={(e) => e.target.value && onDateChange(e.target.value)} />
    </label>
    <label className="att-field att-field-branch" data-locked={branchLocked}>
      <MapPin {...ICON} />
      <span className="visually-hidden">Branch</span>
      <select value={branch} onChange={(e) => onBranchChange(e.target.value)} disabled={branchLocked}>
        <option value="">All branches</option>
        {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
      </select>
    </label>
    {date !== today && (
      <button type="button" className="att-today" onClick={() => onDateChange(today)}>Today</button>
    )}
    <div className="att-service-actions">
      <Button
        variant={scanning ? 'contained' : 'outlined'}
        onClick={onToggleScan}
        startIcon={scanning ? <X {...ICON} /> : <Camera {...ICON} />}
        aria-pressed={scanning}
      >
        {scanning ? 'Stop' : 'Scan'}
      </Button>
      <Button variant="outlined" onClick={onShowCheckInQr} startIcon={<QrCode {...ICON} />}>
        Check-in QR
      </Button>
      <Button variant="outlined" onClick={onShowWelcomeQr} startIcon={<HeartHandshake {...ICON} />}>
        Visitor QR
      </Button>
    </div>
  </div>
);

export default ServiceBar;
