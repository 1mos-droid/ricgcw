import React from 'react';
import { Button, CircularProgress, Skeleton } from '@mui/material';
import { FileText, FileSpreadsheet, FileSearch } from 'lucide-react';
import Section from '../page/Section';
import StatCard from '../page/StatCard';
import EmptyState from '../page/EmptyState';
import DataList from '../page/DataList';
import { safeParseDate } from '../../utils/dateUtils';
import { REPORT_TYPES } from './reportData';
import './reports.css';

const money = (n) => `GHC ${Math.round(Number(n) || 0).toLocaleString()}`;
const dateText = (d) => safeParseDate(d).toLocaleDateString();

const ATTENDANCE_COLUMNS = [
  { key: 'date', label: 'Date', mobile: 'title' },
  { key: 'branch', label: 'Branch', mobile: 'subtitle' },
  { key: 'checkedIn', label: 'Checked in', align: 'right' },
  { key: 'firstTime', label: 'First-time', align: 'right' },
  { key: 'returning', label: 'Returning', align: 'right' },
  { key: 'total', label: 'Total', align: 'right' },
];
const FINANCE_COLUMNS = [
  { key: 'description', label: 'Description', mobile: 'title', render: (t) => t.description || t.category || '—' },
  { key: 'date', label: 'Date', mobile: 'subtitle', render: (t) => dateText(t.date) },
  { key: 'type', label: 'Type', hideBelow: 'md', render: (t) => (t.type === 'expense' ? 'Expense' : 'Income') },
  { key: 'amount', label: 'Amount', align: 'right', render: (t) => money(t.amount) },
];
const MEMBER_COLUMNS = [
  { key: 'name', label: 'Name', mobile: 'title', render: (m) => m.name || '—' },
  { key: 'branch', label: 'Branch', mobile: 'subtitle', render: (m) => m.branch || '—' },
  { key: 'phone', label: 'Phone', hideBelow: 'md', render: (m) => m.phone || '—' },
  { key: 'status', label: 'Status', render: (m) => m.status || '—' },
];
const EVENT_COLUMNS = [
  { key: 'name', label: 'Event', mobile: 'title', render: (e) => e.name || e.title || '—' },
  { key: 'date', label: 'Date', mobile: 'subtitle', render: (e) => dateText(e.date) },
  { key: 'branch', label: 'Branch', hideBelow: 'md', render: (e) => e.branch || '—' },
];

const PREVIEW_ROWS = 6;

const PreviewTable = ({ title, count, columns, rows, ariaLabel }) => (
  <div className="rp-table">
    <div className="rp-table-head">
      <h3>{title}</h3>
      <span>{count.toLocaleString()} {count === 1 ? 'row' : 'rows'}{count > rows.length ? ` · showing ${rows.length}` : ''}</span>
    </div>
    <DataList columns={columns} rows={rows} dense ariaLabel={ariaLabel} />
  </div>
);

/**
 * Live preview of the report being built: summary figures for the chosen
 * type and the first rows of every included section, plus the PDF and
 * spreadsheet export buttons.
 */
export default function ReportPreview({ report, loading, generating, onExport, branchLabel }) {
  const typeTitle = REPORT_TYPES.find((t) => t.id === report.type)?.title || 'General';
  const { summary } = report;
  const has = (key) => report.sections.includes(key);

  const stats = [];
  if (has('financial')) {
    stats.push({ label: 'Income', value: money(summary.income), tone: 'success' });
    stats.push({ label: 'Expenses', value: money(summary.expenses), tone: 'warning' });
    stats.push({ label: 'Net', value: money(summary.net), tone: summary.net < 0 ? 'danger' : 'brand' });
  }
  if (has('members')) stats.push({ label: report.bounds.start || report.bounds.end ? 'New members' : 'Members', value: summary.members.toLocaleString(), tone: 'brand' });
  if (has('attendance')) {
    stats.push({ label: 'Services', value: summary.services.toLocaleString(), footnote: `${summary.averageAttendance} avg check-ins` });
    stats.push({
      label: 'Visitors',
      value: summary.visitors.total.toLocaleString(),
      footnote: `${summary.visitors.firstTime} first time · ${summary.visitors.returning} returning`,
    });
  }
  if (has('events') && report.type === 'general') stats.push({ label: 'Events', value: summary.events.toLocaleString() });

  return (
    <Section
      title="Preview"
      description={`${typeTitle} · ${branchLabel} · ${report.bounds.label}`}
      actions={(
        <div className="rp-export">
          <Button variant="outlined" size="small" disabled={loading || generating || report.isEmpty} onClick={() => onExport('xlsx')} startIcon={generating === 'xlsx' ? <CircularProgress size={14} color="inherit" /> : <FileSpreadsheet size={16} strokeWidth={1.75} />}>
            Excel
          </Button>
          <Button variant="contained" size="small" disabled={loading || generating || report.isEmpty} onClick={() => onExport('pdf')} startIcon={generating === 'pdf' ? <CircularProgress size={14} color="inherit" /> : <FileText size={16} strokeWidth={1.75} />}>
            Download PDF
          </Button>
        </div>
      )}
    >
      {loading ? (
        <div className="rp-skeleton">
          <Skeleton variant="rounded" height={96} />
          <Skeleton variant="rounded" height={180} />
        </div>
      ) : report.isEmpty ? (
        <EmptyState icon={FileSearch} title="Nothing in this range" description="Try a wider date range or another branch. Exports stay off until there is data." />
      ) : (
        <div className="rp-preview">
          <div className="rp-stats">
            {stats.map((s) => <StatCard key={s.label} label={s.label} value={s.value} tone={s.tone} footnote={s.footnote} />)}
          </div>
          {has('attendance') && report.attendanceRows.length > 0 && (
            <PreviewTable title="Attendance" count={report.attendanceRows.length} columns={ATTENDANCE_COLUMNS} rows={report.attendanceRows.slice(0, PREVIEW_ROWS)} ariaLabel="Attendance preview" />
          )}
          {has('financial') && report.financial.length > 0 && (
            <PreviewTable title="Transactions" count={report.financial.length} columns={FINANCE_COLUMNS} rows={report.financial.slice(0, PREVIEW_ROWS)} ariaLabel="Transactions preview" />
          )}
          {has('members') && report.members.length > 0 && (
            <PreviewTable title="Members" count={report.members.length} columns={MEMBER_COLUMNS} rows={report.members.slice(0, PREVIEW_ROWS)} ariaLabel="Members preview" />
          )}
          {has('events') && report.events.length > 0 && (
            <PreviewTable title="Events" count={report.events.length} columns={EVENT_COLUMNS} rows={report.events.slice(0, PREVIEW_ROWS)} ariaLabel="Events preview" />
          )}
          <p className="rp-note">Visitors are anonymous counts. Reports never include visitor names or contact details.</p>
        </div>
      )}
    </Section>
  );
}
