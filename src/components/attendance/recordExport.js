import { format } from 'date-fns';
import { getVisitorCounts } from '../../services/attendanceService';
import { saveBrandedWorkbook } from '../../utils/brandedWorkbook';
import { safeParseDate } from '../../utils/dateUtils';

/**
 * Spreadsheet rows for one service: present and absent members plus the
 * anonymous visitor counts (never names).
 * @param {object} record - Attendance record.
 * @param {Array<object>} absent - Members not marked present.
 * @returns {Array<Array<string|number>>}
 */
export const buildRecordRows = (record, absent) => {
  const visitors = getVisitorCounts(record);
  return [
    ['Service', format(safeParseDate(record.date), 'yyyy-MM-dd'), record.branch || 'Main'],
    ['First-time visitors', visitors.firstTime],
    ['Returning visitors', visitors.returning],
    [],
    ['Status', 'Name', 'Member ID'],
    ...(record.attendees || []).filter(Boolean).map((m) => ['Present', m.name || 'Unknown', m.memberId || '']),
    ...absent.map((m) => ['Absent', m.name || 'Unknown', m.memberId || '']),
  ];
};

/**
 * Downloads the service report as an Excel file.
 * @param {object} record - Attendance record.
 * @param {Array<object>} absent - Members not marked present.
 * @returns {Promise<void>}
 */
export const downloadRecordWorkbook = (record, absent) => saveBrandedWorkbook({
  title: 'Attendance report',
  sheets: [{ name: 'Attendance', rows: buildRecordRows(record, absent) }],
  fileName: `Attendance_${record.id || 'service'}`,
});
