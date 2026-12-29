import React, { useMemo, useState } from 'react';
import { CalendarDays, History, UserRoundPlus, Users } from 'lucide-react';
import { format } from 'date-fns';
import Section from '../page/Section';
import StatCard from '../page/StatCard';
import DataList from '../page/DataList';
import EmptyState from '../page/EmptyState';
import StatusChip from '../page/StatusChip';
import YearSelect from '../page/YearSelect';
import { getVisitorCounts, getVisitorTotals } from '../../services/attendanceService';
import { safeParseDate } from '../../utils/dateUtils';
import { filterByYear, getCurrentYear, listYears } from '../../utils/yearUtils';
import './attendance.css';

const memberCount = (record) => (record.attendees || []).filter((a) => a && a.id).length;

const safeFormat = (value, pattern) => {
  try {
    return format(safeParseDate(value), pattern);
  } catch {
    return 'Invalid Date';
  }
};

const COLUMNS = [
  {
    key: 'date',
    label: 'Service',
    render: (r) => (
      <span className="att-date-cell">
        <span>{safeFormat(r.date, 'MMM dd, yyyy')}</span>
        <span>{safeFormat(r.date, 'EEEE')}</span>
      </span>
    ),
  },
  { key: 'branch', label: 'Branch', mobile: 'subtitle', render: (r) => <StatusChip tone="neutral" dot={false} label={r.branch || 'Main'} /> },
  { key: 'members', label: 'Members', align: 'right', render: (r) => <span className="mono">{memberCount(r)}</span> },
  { key: 'firstTime', label: 'First time', align: 'right', render: (r) => <span className="mono">{getVisitorCounts(r).firstTime}</span> },
  { key: 'returning', label: 'Returning', align: 'right', hideBelow: 'lg', render: (r) => <span className="mono">{getVisitorCounts(r).returning}</span> },
  {
    key: 'total',
    label: 'Total',
    align: 'right',
    render: (r) => {
      const v = getVisitorCounts(r);
      return <strong className="mono">{memberCount(r) + v.firstTime + v.returning}</strong>;
    },
  },
];

/**
 * Past services with member and visitor counts, a 12-service trend and
 * headline numbers, one calendar year at a time. Rows open the service report.
 *
 * @param {object} props
 * @param {Array<object>} props.records - Attendance records, newest first.
 * @param {boolean} props.loading
 * @param {(record: object) => void} props.onOpen
 */
const ServiceHistory = ({ records: allRecords, loading, onOpen }) => {
  const [year, setYear] = useState(() => getCurrentYear());
  const years = useMemo(() => listYears(allRecords.map((r) => r.date)), [allRecords]);
  const records = useMemo(() => filterByYear(allRecords, year), [allRecords, year]);
  const period = year === 'all' ? 'All time' : String(year);

  const stats = useMemo(() => {
    const avg = records.length ? Math.round(records.reduce((n, r) => n + memberCount(r), 0) / records.length) : 0;
    return {
      avg,
      spark: records.slice(0, 8).map(memberCount).reverse(),
      visitors: getVisitorTotals(records),
      services: records.length,
    };
  }, [records]);

  const trend = useMemo(() => {
    const last = records.slice(0, 12).reverse();
    const peak = Math.max(1, ...last.map((r) => memberCount(r) + getVisitorTotals([r]).total));
    return last.map((r) => {
      const members = memberCount(r);
      const guests = getVisitorTotals([r]).total;
      return {
        id: r.id,
        label: safeFormat(r.date, 'd MMM'),
        title: `${safeFormat(r.date, 'EEE d MMM yyyy')} · ${r.branch || 'Main'}: ${members} members, ${guests} visitors`,
        members: (members / peak) * 100,
        guests: (guests / peak) * 100,
      };
    });
  }, [records]);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        <YearSelect years={years} value={year} onChange={setYear} allowAll />
      </div>
      <div className="att-history-stats">
        <StatCard label="Average members" value={stats.avg} icon={Users} tone="brand" spark={stats.spark} footnote={`Per service · ${period}`} loading={loading} />
        <StatCard label="Visitors" value={stats.visitors.total} icon={UserRoundPlus} tone="warning" footnote={`${stats.visitors.firstTime} first time · ${period}`} loading={loading} />
        <StatCard label="Services recorded" value={stats.services} icon={CalendarDays} footnote={period} loading={loading} />
      </div>

      {trend.length > 1 && (
        <Section
          title="Trend"
          description="The last 12 services"
          actions={<div className="att-legend"><span><i />Members</span><span><i data-kind="visitors" />Visitors</span></div>}
          sx={{ mb: 2 }}
        >
          <div className="att-trend" role="img" aria-label="Attendance over the last services">
            {trend.map((t) => (
              <div key={t.id} className="att-trend-col" title={t.title}>
                {t.guests > 0 && <span className="att-trend-bar" data-kind="visitors" style={{ height: `${t.guests}%` }} />}
                <span className="att-trend-bar" style={{ height: `${t.members}%` }} />
              </div>
            ))}
          </div>
          <div className="att-trend-axis" aria-hidden>
            {trend.map((t) => <span key={t.id}>{t.label}</span>)}
          </div>
        </Section>
      )}

      <Section title="Service history" description="Tap a service to see who came, edit, print or export." padding="none">
        <DataList
          columns={COLUMNS}
          rows={records}
          loading={loading}
          getRowId={(r) => r.id}
          onRowClick={onOpen}
          ariaLabel="Service history"
          empty={<EmptyState compact icon={History} title={years.length > 1 ? `No services recorded in ${period} yet` : 'No services recorded yet'} description={years.length > 1 ? 'Each year starts fresh. Pick an earlier year above to see its services.' : 'Save attendance on the Check-in tab and it shows up here.'} />}
        />
      </Section>
    </div>
  );
};

export default ServiceHistory;
