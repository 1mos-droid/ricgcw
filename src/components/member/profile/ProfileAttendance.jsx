import React, { useEffect, useMemo, useState } from 'react';
import { Button, Skeleton } from '@mui/material';
import { CalendarCheck, Download, Printer } from 'lucide-react';
import QRCode from 'react-qr-code';
import { getAttendanceRecords, parseAttendanceRecordId } from '../../../services/attendanceService';
import { getMemberServiceDays } from '../../../utils/attendeeCounts';
import { safeParseDate } from '../../../utils/dateUtils';
import { saveQrImage } from '../../../utils/qrImage';
import { filterByYear, getCurrentYear, listYears } from '../../../utils/yearUtils';
import EmptyState from '../../page/EmptyState';
import YearSelect from '../../page/YearSelect';
import MemberIdCardPrint from './MemberIdCardPrint';
import { formatProfileDate } from './profileFormat';

const NO_ONE = [];
const ICON = { size: 16, strokeWidth: 1.75 };

const downloadQr = (member) => saveQrImage('MemberQRCode', {
  title: member.name,
  note: member.memberId || undefined,
  fileName: `${member.name}_QR.png`,
});

/** One list row per service day, naming the branches it was recorded at. */
const toEntry = ({ day, records }) => ({
  day,
  // Midday, so the date reads the same in every time zone.
  date: `${day}T12:00:00`,
  places: [...new Set(records.map((r) => r.branch || parseAttendanceRecordId(r.id)?.branch).filter((name) => name && name !== 'All'))],
});

/** Check-in QR ID and the days this member was recorded at a service. */
export default function ProfileAttendance({ member, directory = NO_ONE }) {
  const [records, setRecords] = useState(null);
  const [failed, setFailed] = useState(false);
  const [printing, setPrinting] = useState(false);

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
  const history = useMemo(() => getMemberServiceDays(records, member, directory).map(toEntry), [records, member, directory]);

  const [year, setYear] = useState(() => getCurrentYear());
  const years = useMemo(() => listYears(history.map((entry) => entry.day)), [history]);
  const shown = useMemo(() => filterByYear(history, year, (entry) => entry.day), [history, year]);

  const last30 = history.filter((entry) => now - safeParseDate(entry.date) <= 30 * 86400000).length;
  const qrValue = member.memberId || member.id;

  return (
    <div className="mp-stack">
      {printing && <MemberIdCardPrint member={member} qrValue={qrValue} onDone={() => setPrinting(false)} />}
      <section className="mp-id-card" aria-label="Check-in QR ID">
        <div className="mp-qr"><QRCode id="MemberQRCode" value={qrValue} size={120} level="H" /></div>
        <div>
          <h3>Check-in QR ID</h3>
          <p className="mp-muted">Scan at the welcome desk for instant check-in. Code: <span className="mp-mono">{member.memberId || 'ID pending'}</span></p>
          <div className="mp-id-actions">
            <Button size="small" variant="outlined" startIcon={<Download {...ICON} />} onClick={() => downloadQr(member)}>Save image</Button>
            <Button size="small" variant="outlined" startIcon={<Printer {...ICON} />} onClick={() => setPrinting(true)}>Print ID card</Button>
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
              <div className="mp-kpi"><span>{year === 'all' ? 'Service days' : `Service days in ${year}`}</span><strong>{shown.length}</strong></div>
              <div className="mp-kpi"><span>Last 30 days</span><strong>{last30}</strong></div>
              <div className="mp-kpi"><span>Last seen</span><strong style={{ fontSize: 15 }}>{history[0] ? formatProfileDate(history[0].date) : '—'}</strong></div>
            </div>
            {shown.length === 0 ? (
              <EmptyState compact icon={CalendarCheck} title={failed ? 'Attendance could not be loaded' : year === 'all' ? 'No check-ins yet' : `No check-ins in ${year}`} description={failed ? 'Try again in a moment.' : 'Services this member attends will appear here.'} />
            ) : (
              <ul className="mp-list" style={{ marginTop: 12 }}>
                {shown.slice(0, year === 'all' ? 20 : undefined).map((entry) => (
                  <li key={entry.day}>
                    <span className="mp-list-main">
                      <strong>{formatProfileDate(entry.date, 'EEEE, d MMM yyyy')}</strong>
                      <span>{entry.places.join(' · ') || 'Service'}</span>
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
