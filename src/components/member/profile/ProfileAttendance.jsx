import React, { useEffect, useMemo, useState } from 'react';
import { Button, Skeleton } from '@mui/material';
import { CalendarCheck, Download, Printer } from 'lucide-react';
import QRCode from 'react-qr-code';
import { getAttendanceRecords, parseAttendanceRecordId } from '../../../services/attendanceService';
import { safeParseDate } from '../../../utils/dateUtils';
import { filterByYear, getCurrentYear, listYears } from '../../../utils/yearUtils';
import EmptyState from '../../page/EmptyState';
import YearSelect from '../../page/YearSelect';
import { formatProfileDate } from './profileFormat';

const ICON = { size: 16, strokeWidth: 1.75 };

const downloadQr = (name) => {
  const svg = document.getElementById('MemberQRCode');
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
    link.download = `${name}_QR.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };
  img.src = `data:image/svg+xml;base64,${btoa(svgData)}`;
};

const recordDate = (record) => record.date || parseAttendanceRecordId(record.id)?.day || record.createdAt;

const attendedBy = (record, member) => (record.attendees || []).some((attendee) => attendee && (
  (attendee.id && attendee.id === member.id)
  || (attendee.memberId && (attendee.memberId === member.id || (member.memberId && attendee.memberId === member.memberId)))
));

/** Check-in QR ID and the services this member has been recorded at. */
export default function ProfileAttendance({ member }) {
  const [records, setRecords] = useState(null);
  const [failed, setFailed] = useState(false);

  // Loaded only when this tab is opened, so browsing profiles stays cheap.
  useEffect(() => {
    let cancelled = false;
    getAttendanceRecords().then((result) => {
      if (cancelled) return;
      if (result.success) setRecords(result.data || []);
      else { setFailed(true); setRecords([]); }
    });
    return () => { cancelled = true; };
  }, []);

  const [now] = useState(() => Date.now());
  const history = useMemo(() => (records || [])
    .filter((record) => attendedBy(record, member))
    .map((record) => ({ id: record.id, date: recordDate(record), branch: record.branch || parseAttendanceRecordId(record.id)?.branch, service: record.serviceType || record.service }))
    .sort((a, b) => safeParseDate(b.date || 0) - safeParseDate(a.date || 0)), [records, member]);

  const [year, setYear] = useState(() => getCurrentYear());
  const years = useMemo(() => listYears(history.map((entry) => entry.date)), [history]);
  const shown = useMemo(() => filterByYear(history, year), [history, year]);

  const last30 = history.filter((entry) => now - safeParseDate(entry.date || 0) <= 30 * 86400000).length;
  const qrValue = member.memberId || member.id;

  return (
    <div className="mp-stack">
      <section className="mp-id-card" aria-label="Check-in QR ID">
        <div className="mp-qr"><QRCode id="MemberQRCode" value={qrValue} size={120} level="H" /></div>
        <div>
          <h3>Check-in QR ID</h3>
          <p className="mp-muted">Scan at the welcome desk for instant check-in. Code: <span className="mp-mono">{member.memberId || 'ID pending'}</span></p>
          <div className="mp-id-actions">
            <Button size="small" variant="outlined" startIcon={<Download {...ICON} />} onClick={() => downloadQr(member.name)}>Save image</Button>
            <Button size="small" variant="outlined" startIcon={<Printer {...ICON} />} onClick={() => window.print()}>Print ID card</Button>
          </div>
        </div>
      </section>

      <section>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
          <h3 className="mp-group-title" style={{ margin: 0 }}>Attendance history</h3>
          <YearSelect years={years} value={year} onChange={setYear} allowAll />
        </div>
        {records === null ? (
          <div className="mp-kpis">{[0, 1, 2].map((index) => <Skeleton key={index} variant="rounded" height={68} />)}</div>
        ) : (
          <>
            <div className="mp-kpis">
              <div className="mp-kpi"><span>{year === 'all' ? 'Services' : `Services in ${year}`}</span><strong>{shown.length}</strong></div>
              <div className="mp-kpi"><span>Last 30 days</span><strong>{last30}</strong></div>
              <div className="mp-kpi"><span>Last seen</span><strong style={{ fontSize: 15 }}>{history[0] ? formatProfileDate(history[0].date) : '—'}</strong></div>
            </div>
            {shown.length === 0 ? (
              <EmptyState compact icon={CalendarCheck} title={failed ? 'Attendance could not be loaded' : year === 'all' ? 'No check-ins yet' : `No check-ins in ${year}`} description={failed ? 'Try again in a moment.' : 'Services this member attends will appear here.'} />
            ) : (
              <ul className="mp-list" style={{ marginTop: 12 }}>
                {shown.slice(0, year === 'all' ? 20 : undefined).map((entry) => (
                  <li key={entry.id}>
                    <span className="mp-list-main">
                      <strong>{formatProfileDate(entry.date, 'EEEE, d MMM yyyy')}</strong>
                      <span>{[entry.branch, entry.service].filter(Boolean).join(' · ') || 'Service'}</span>
                    </span>
                    <CalendarCheck {...ICON} color="var(--color-success)" aria-hidden="true" />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
