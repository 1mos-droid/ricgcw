import { format } from 'date-fns';
import { getVisitorCounts } from '../../services/attendanceService';
import { safeParseDate } from '../../utils/dateUtils';

const csvCell = (value) => {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/**
 * Builds a CSV of one service: present and absent members plus the
 * anonymous visitor counts (never names).
 * @param {object} record - Attendance record.
 * @param {Array<object>} absent - Members not marked present.
 * @returns {string} CSV text.
 */
export const buildRecordCsv = (record, absent) => {
  const visitors = getVisitorCounts(record);
  const rows = [
    ['Service', format(safeParseDate(record.date), 'yyyy-MM-dd'), record.branch || 'Main'],
    ['First-time visitors', visitors.firstTime],
    ['Returning visitors', visitors.returning],
    [],
    ['Status', 'Name', 'Member ID'],
    ...(record.attendees || []).filter(Boolean).map((m) => ['Present', m.name || 'Unknown', m.memberId || '']),
    ...absent.map((m) => ['Absent', m.name || 'Unknown', m.memberId || '']),
  ];
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
};

/**
 * Downloads the service CSV in the browser.
 * @param {object} record - Attendance record.
 * @param {Array<object>} absent - Members not marked present.
 */
export const downloadRecordCsv = (record, absent) => {
  const blob = new Blob([`\uFEFF${buildRecordCsv(record, absent)}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Attendance_${record.id || 'service'}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
