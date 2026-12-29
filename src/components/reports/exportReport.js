/**
 * PDF and spreadsheet export for built reports. jsPDF, jspdf-autotable and
 * xlsx are loaded with dynamic import() at the moment of export so they
 * never weigh on the Reports page's first load.
 *
 * @module components/reports/exportReport
 */

import { saveBrandedWorkbook } from '../../utils/brandedWorkbook';
import { safeParseDate } from '../../utils/dateUtils';
import { addPdfFooters, addPdfLetterhead, PDF_BRAND as BRAND, PDF_INK as INK, PDF_MARGIN, PDF_MUTED as MUTED } from '../../utils/pdfLetterhead';
import { flattenRecord, REPORT_TYPES } from './reportData';

const money = (n) => `GHC ${Math.round(Number(n) || 0).toLocaleString()}`;
const day = (d) => safeParseDate(d).toLocaleDateString();

/**
 * Builds the export file name, e.g. `attendance_report_Mallam_March_2026`.
 * @param {{ type: string, branch: string, fileLabel: string }} input
 * @returns {string}
 */
export const buildFileName = ({ type, branch, fileLabel }) => (
  `${type}_report_${String(branch || 'all').replace(/\s+/g, '_')}_${fileLabel}`
);

const sectionTitle = (doc, text, y) => {
  doc.setFontSize(14);
  doc.setTextColor(...INK);
  doc.text(text, 14, y);
  return y + 6;
};

const ensureRoom = (doc, y, needed = 40) => {
  if (y + needed > doc.internal.pageSize.getHeight() - PDF_MARGIN.bottom) {
    doc.addPage();
    return 20;
  }
  return y;
};

/**
 * Writes the report as a PDF and triggers the download.
 * @param {object} report - From buildReport().
 * @param {{ branchLabel: string, fileName: string }} meta
 * @returns {Promise<void>}
 */
export const exportPdf = async (report, { branchLabel, fileName }) => {
  const [jspdfModule, autoTableModule] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const JsPDF = jspdfModule.jsPDF || jspdfModule.default;
  const autoTable = autoTableModule.default || autoTableModule.autoTable;
  const doc = new JsPDF();
  const typeTitle = REPORT_TYPES.find((t) => t.id === report.type)?.title || 'General';
  const table = (opts) => {
    autoTable(doc, {
      theme: 'grid',
      margin: PDF_MARGIN,
      styles: { fontSize: 8, textColor: INK, lineColor: [227, 231, 227], lineWidth: 0.1 },
      headStyles: { fillColor: BRAND, textColor: 255, fontStyle: 'bold' },
      ...opts,
    });
    return doc.lastAutoTable.finalY + 12;
  };

  let y = 6 + await addPdfLetterhead(doc, {
    title: `${typeTitle} report`,
    lines: [`${branchLabel} · ${report.bounds.label}`, `Generated ${new Date().toLocaleString()}`],
  });

  if (report.sections.includes('financial') && report.financial.length > 0) {
    y = sectionTitle(doc, 'Financial statement', y);
    y = table({
      head: [['Summary', 'Amount']],
      body: [
        ['Total income (contributions)', money(report.summary.income)],
        ['Total expenses', money(report.summary.expenses)],
        ['Net balance', money(report.summary.net)],
      ],
      startY: y,
      styles: { fontSize: 9, fontStyle: 'bold', textColor: INK },
    });
    [['Income', report.income], ['Expenses', report.expenses]].forEach(([label, rows]) => {
      y = ensureRoom(doc, y);
      y = sectionTitle(doc, label, y);
      if (rows.length === 0) {
        doc.setFontSize(9);
        doc.setTextColor(...MUTED);
        doc.text(`No ${label.toLowerCase()} records.`, 14, y + 2);
        y += 12;
        return;
      }
      y = table({
        head: [['Date', 'Description', 'Branch', 'Amount']],
        body: rows.map((t) => [day(t.date), t.description || '—', t.branch || t.category || '—', money(t.amount)]),
        startY: y,
      });
    });
  }

  if (report.members.length > 0) {
    y = ensureRoom(doc, y);
    y = sectionTitle(doc, `Membership (${report.members.length})`, y);
    y = table({
      head: [['Name', 'Branch', 'Phone', 'Status']],
      body: report.members.map((m) => [m.name || '—', m.branch || '—', m.phone || '—', m.status || '—']),
      startY: y,
    });
  }

  if (report.attendanceRows.length > 0) {
    const { visitors } = report.summary;
    y = ensureRoom(doc, y);
    y = sectionTitle(doc, 'Attendance', y);
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(
      `${report.summary.services} services · ${report.summary.checkedIn} check-ins · ${visitors.total} visitors (${visitors.firstTime} first time, ${visitors.returning} returning). Visitors are anonymous counts.`,
      14, y,
    );
    y = table({
      head: [['Date', 'Branch', 'Checked in', 'First-time visitors', 'Returning visitors', 'Total']],
      body: report.attendanceRows.map((r) => [r.date, r.branch, r.checkedIn, r.firstTime, r.returning, r.total]),
      foot: [['Total', '', report.summary.checkedIn, visitors.firstTime, visitors.returning, report.summary.checkedIn + visitors.total]],
      footStyles: { fillColor: [243, 245, 243], textColor: INK, fontStyle: 'bold' },
      startY: y + 3,
    });
  }

  if (report.events.length > 0) {
    y = ensureRoom(doc, y);
    y = sectionTitle(doc, `Events (${report.events.length})`, y);
    table({
      head: [['Event', 'Date', 'Branch', 'Location']],
      body: report.events.map((e) => [e.name || e.title || '—', day(e.date), e.branch || '—', e.isOnline ? 'Online' : (e.location || '—')]),
      startY: y,
    });
  }

  await addPdfFooters(doc);
  doc.save(`${fileName}.pdf`);
};

/**
 * Writes one sheet per section (attendance with visitor columns) and
 * triggers the download.
 * @param {object} report - From buildReport().
 * @param {{ fileName: string }} meta
 * @returns {Promise<void>}
 */
export const exportXlsx = async (report, { fileName }) => {
  const sheets = [];
  const add = (name, rows) => { if (rows.length > 0) sheets.push({ name, rows }); };
  add('Financial', report.financial.map(flattenRecord));
  add('Members', report.members.map(flattenRecord));
  add('Attendance', report.attendanceRows.map((r) => ({
    Date: r.date,
    Branch: r.branch,
    'Checked in': r.checkedIn,
    'First-time visitors': r.firstTime,
    'Returning visitors': r.returning,
    Total: r.total,
  })));
  add('Events', report.events.map(flattenRecord));
  const typeTitle = REPORT_TYPES.find((t) => t.id === report.type)?.title || 'General';
  await saveBrandedWorkbook({ title: `${typeTitle} report, ${report.bounds.label}`, sheets, fileName });
};
