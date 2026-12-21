import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@mui/material';
import { LineChart as LineChartIcon, ArrowRight } from 'lucide-react';
import Section from '../page/Section';
import EmptyState from '../page/EmptyState';
import './dashboard.css';

const TrendChart = lazy(() => import('./charts/TrendChart'));

const RANGES = [
  { key: 8, label: '8 services' },
  { key: 16, label: '16' },
  { key: 52, label: 'Year' },
];

const SERIES = [
  { key: 'members', name: 'Checked in', type: 'area' },
  { key: 'visitors', name: 'Visitors', type: 'line' },
];

/**
 * Attendance per service day: checked-in people as a gradient area and
 * anonymous visitors as a line, on one shared count axis.
 */
export default function AttendanceTrendCard({ days, loading, height = 260 }) {
  const [range, setRange] = useState(8);
  const data = useMemo(() => (days || []).slice(-range), [days, range]);
  const summary = useMemo(() => {
    if (!data.length) return null;
    const peak = data.reduce((best, d) => (d.members > best.members ? d : best), data[0]);
    const average = Math.round(data.reduce((sum, d) => sum + d.members, 0) / data.length);
    const visitors = data.reduce((sum, d) => sum + d.visitors, 0);
    return { peak, average, visitors };
  }, [data]);

  return (
    <Section
      title="Attendance trend"
      description="People checked in per service, with anonymous visitor counts"
      actions={(
        <div className="db-seg" role="group" aria-label="Range">
          {RANGES.map((r) => (
            <button key={r.key} type="button" aria-pressed={range === r.key} onClick={() => setRange(r.key)}>{r.label}</button>
          ))}
        </div>
      )}
      sx={{ height: '100%' }}
    >
      {loading ? (
        <Skeleton variant="rounded" height={height} />
      ) : !summary ? (
        <EmptyState
          compact
          icon={LineChartIcon}
          title="No attendance yet"
          description="Check people in on the Attendance page to start the trend."
          action={<Link className="db-link" to="/attendance">Open attendance <ArrowRight size={14} strokeWidth={1.75} /></Link>}
        />
      ) : (
        <>
          <div className="dbc-summary">
            <span className="dbc-summary-item">
              <span className="dbc-summary-value">{summary.average.toLocaleString()}</span>
              <span className="dbc-summary-label">Average per service</span>
            </span>
            <span className="dbc-summary-item">
              <span className="dbc-summary-value">{summary.peak.members.toLocaleString()}</span>
              <span className="dbc-summary-label">Peak · {summary.peak.label}</span>
            </span>
            <span className="dbc-summary-item">
              <span className="dbc-summary-value">{summary.visitors.toLocaleString()}</span>
              <span className="dbc-summary-label">Visitors in range</span>
            </span>
          </div>
          <Suspense fallback={<Skeleton variant="rounded" height={height} />}>
            <TrendChart data={data} series={SERIES} height={height} ariaLabel="Attendance per service" />
          </Suspense>
        </>
      )}
    </Section>
  );
}
