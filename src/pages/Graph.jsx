import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@mui/material';
import { Activity, ArrowRight, Percent, Users, UserPlus, Wallet } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { useWorkspace } from '../context/WorkspaceContext';
import PageHeader from '../components/page/PageHeader';
import Section from '../components/page/Section';
import StatCard from '../components/page/StatCard';
import EmptyState from '../components/page/EmptyState';
import YearSelect from '../components/page/YearSelect';
import { buildServiceAnalytics } from '../components/dashboard/analyticsData';
import { formatMoney, formatMoneyCompact } from '../components/dashboard/dashboardMetrics';
import { getCurrentYear, getRecordYear, listYears } from '../utils/yearUtils';
import '../components/dashboard/dashboard.css';

const TrendChart = lazy(() => import('../components/dashboard/charts/TrendChart'));

const RECENT = [
  { key: 8, label: 'Last 8 services' },
  { key: 16, label: 'Last 16' },
];

const toRows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

const ChartSection = ({ title, description, loading, empty, height = 280, children }) => (
  <Section title={title} description={description} sx={{ height: '100%' }}>
    {loading ? (
      <Skeleton variant="rounded" height={height} />
    ) : empty ? (
      <EmptyState
        compact
        icon={Activity}
        title="No services in this period yet"
        description="Check people in on the Attendance page, or pick an earlier year above."
        action={<Link className="db-link" to="/attendance">Open attendance <ArrowRight size={14} strokeWidth={1.75} /></Link>}
      />
    ) : (
      <Suspense fallback={<Skeleton variant="rounded" height={height} />}>{children}</Suspense>
    )}
  </Section>
);

/**
 * Analytics view: attendance rate, check-ins with anonymous visitors, and
 * giving on service days, with one range control for every chart: a calendar
 * year (the default), or the most recent services.
 */
const Graph = () => {
  const { filterData } = useWorkspace();
  const [raw, setRaw] = useState({ attendance: [], transactions: [], members: [] });
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(() => getCurrentYear());
  const [recent, setRecent] = useState(null);

  useEffect(() => {
    document.title = 'Analytics | RICGCW';
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const [attendance, transactions, members] = await Promise.all([
          getDocs(collection(db, 'attendance')),
          getDocs(collection(db, 'transactions')),
          getDocs(collection(db, 'members')),
        ]);
        if (active) setRaw({ attendance: toRows(attendance), transactions: toRows(transactions), members: toRows(members) });
      } catch (err) {
        console.error('Graph page fetch error:', err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const { points } = useMemo(() => buildServiceAnalytics({
    attendance: filterData(raw.attendance || []) || [],
    transactions: filterData(raw.transactions || []) || [],
    members: filterData(raw.members || []) || [],
  }), [raw, filterData]);

  const years = useMemo(() => listYears(points.map((p) => p.day)), [points]);
  const visible = useMemo(() => {
    if (recent) return points.slice(-recent);
    return year === 'all' ? points : points.filter((p) => getRecordYear(p.day) === year);
  }, [points, recent, year]);
  const rangeTotals = useMemo(() => {
    const sum = (key) => visible.reduce((acc, p) => acc + p[key], 0);
    return {
      services: visible.length,
      checkIns: visible.length ? Math.round(sum('members') / visible.length) : 0,
      rate: visible.length ? Math.round(sum('rate') / visible.length) : 0,
      visitors: sum('visitors'),
      giving: sum('giving'),
      bestDay: visible.reduce((best, p) => (!best || p.members > best.members ? p : best), null),
    };
  }, [visible]);
  const empty = !loading && visible.length === 0;

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Attendance, visitors and giving across your services."
        actions={(
          <>
            <div className="db-seg" role="group" aria-label="Recent services">
              {RECENT.map((r) => (
                <button key={r.key} type="button" aria-pressed={recent === r.key} onClick={() => setRecent(recent === r.key ? null : r.key)}>{r.label}</button>
              ))}
            </div>
            <YearSelect years={years} value={year} onChange={(next) => { setYear(next); setRecent(null); }} allowAll sx={{ opacity: recent ? 0.6 : 1 }} />
          </>
        )}
      />

      <div className="db-page">
        <div className="db-kpis">
          <StatCard label="Avg check-ins" value={rangeTotals.checkIns.toLocaleString()} icon={Users} tone="brand" spark={visible.map((p) => p.members)} footnote={`${rangeTotals.services} services`} loading={loading} />
          <StatCard label="Avg attendance rate" value={`${rangeTotals.rate}%`} icon={Percent} spark={visible.map((p) => p.rate)} footnote="of the member registry" loading={loading} />
          <StatCard label="Visitors" value={rangeTotals.visitors.toLocaleString()} icon={UserPlus} tone="warning" spark={visible.map((p) => p.visitors)} footnote="Anonymous counts" loading={loading} />
          <StatCard label="Giving on service days" value={<span title={formatMoney(rangeTotals.giving)}>{formatMoneyCompact(rangeTotals.giving)}</span>} icon={Wallet} tone="success" spark={visible.map((p) => p.giving)} loading={loading} />
        </div>

        <div className="db-bento">
          <div className="db-span-8">
            <ChartSection title="Check-ins and visitors" description="People checked in per service, with anonymous visitor counts" loading={loading} empty={empty}>
              <TrendChart
                data={visible}
                series={[{ key: 'members', name: 'Checked in', type: 'area' }, { key: 'visitors', name: 'Visitors', type: 'line' }]}
                ariaLabel="Check-ins and visitors per service"
              />
            </ChartSection>
          </div>
          <div className="db-span-4">
            <ChartSection title="Attendance rate" description="Check-ins as a share of the registry" loading={loading} empty={empty}>
              <TrendChart
                data={visible}
                series={[{ key: 'rate', name: 'Rate', type: 'area' }]}
                formatValue={(v) => `${v}%`}
                formatAxis={(v) => `${v}%`}
                ariaLabel="Attendance rate per service"
              />
            </ChartSection>
          </div>
          <div className="db-span-12">
            <ChartSection title="Giving on service days" description="Contributions recorded on each service date (GHC)" loading={loading} empty={empty} height={260}>
              <TrendChart
                data={visible}
                series={[{ key: 'giving', name: 'Giving', type: 'bar', colorIndex: 2 }]}
                formatValue={formatMoney}
                height={260}
                ariaLabel="Giving per service day"
              />
            </ChartSection>
          </div>
        </div>

        {rangeTotals.bestDay && !loading && (
          <p className="db-row-meta" style={{ margin: 0 }}>
            Best attended service: {rangeTotals.bestDay.label} with {rangeTotals.bestDay.members.toLocaleString()} check-ins.
          </p>
        )}
      </div>
    </>
  );
};

export default Graph;
