import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Skeleton } from '@mui/material';
import { ArrowDownLeft, CalendarDays, CalendarX, ChartNoAxesColumn, Play, UserPlus } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import PageHeader from '../components/page/PageHeader';
import Section from '../components/page/Section';
import StatCard from '../components/page/StatCard';
import EmptyState from '../components/page/EmptyState';
import YearSelect from '../components/page/YearSelect';
import DataList from '../components/page/DataList';
import useReportSources from '../components/reports/useReportSources';
import { formatGHS, formatGHSCompact } from '../components/finance/financeUtils';
import TopAttendance from '../components/yearReview/TopAttendance';
import YearStory from '../components/yearReview/YearStory';
import { buildYearReview, formatServiceDay, plural } from '../components/yearReview/yearReviewData';
import { getRecapYear, listYears } from '../utils/yearUtils';
import '../components/dashboard/dashboard.css';

const FinancialChart = lazy(() => import('../components/FinancialChart'));

const BRANCH_COLUMNS = [
  { key: 'name', label: 'Branch', mobile: 'title' },
  { key: 'income', label: 'Income', align: 'right', render: (b) => formatGHS(b.income) },
  { key: 'services', label: 'Service days', align: 'right', render: (b) => b.count },
  { key: 'best', label: 'Highest attendance', align: 'right', render: (b) => (b.best ? b.best.total.toLocaleString() : '0') },
  { key: 'day', label: 'On', align: 'right', render: (b) => (b.best ? formatServiceDay(b.best.day) : '') },
];

/**
 * One calendar year of the church for its leaders: a full-screen story and,
 * below it, the same results kept as a record. ?year=2026 picks the year and
 * ?play=1 opens the story straight away.
 */
const YearInReview = () => {
  const { showNotification, isBranchRestricted, userBranch } = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();
  const { sources, loading } = useReportSources(showNotification);
  const [playing, setPlaying] = useState(() => searchParams.get('play') === '1');
  const year = Number(searchParams.get('year')) || getRecapYear();
  const branch = isBranchRestricted ? userBranch : 'all';

  useEffect(() => {
    document.title = `${year} in review | RICGCW`;
  }, [year]);

  const years = useMemo(() => listYears([
    ...sources.transactions.map((t) => t.date),
    ...sources.attendance.map((a) => a.date),
  ]), [sources]);
  const review = useMemo(() => buildYearReview(sources, { year, branch }), [sources, year, branch]);
  const { money, services, people, growth } = review;
  const branchRows = useMemo(() => money.byBranch.map((b) => ({
    count: 0, best: null, ...services.byBranch.find((s) => s.name === b.name), ...b,
  })), [money, services]);

  const close = useCallback(() => {
    setPlaying(false);
    setSearchParams({ year: String(year) }, { replace: true });
  }, [setSearchParams, year]);

  const saveImage = async () => {
    try {
      const { saveRecapImage } = await import('../components/yearReview/recapImage');
      await saveRecapImage(review);
    } catch (err) {
      console.error('Recap image error:', err);
      showNotification('The image could not be saved. Please try again.', 'error');
    }
  };

  const earlier = years.find((y) => y < year);
  const empty = !loading && review.isEmpty;

  return (
    <>
      <PageHeader
        title={`${year} in review`}
        description={review.complete ? 'Giving, attendance and the people who came most often.' : 'The year so far. The final figures settle after 31 December.'}
        actions={(
          <>
            <YearSelect years={years} value={year} onChange={(next) => setSearchParams({ year: String(next) })} />
            <Button variant="contained" startIcon={<Play size={18} strokeWidth={1.75} />} disabled={loading || empty} onClick={() => setPlaying(true)}>
              Play recap
            </Button>
          </>
        )}
      />

      {empty ? (
        <EmptyState
          icon={CalendarX}
          title={`Nothing recorded in ${year}`}
          description="Giving and attendance recorded during the year will build its recap."
          action={earlier && <Button variant="outlined" color="inherit" onClick={() => setSearchParams({ year: String(earlier) })}>Open {earlier}</Button>}
        />
      ) : (
        <div className="db-page">
          <div className="db-kpis">
            <StatCard
              label="Total income"
              value={<span title={formatGHS(money.income)}>{formatGHSCompact(money.income)}</span>}
              icon={ArrowDownLeft}
              tone="success"
              delta={money.change ?? undefined}
              deltaLabel={money.change === null ? undefined : `vs ${year - 1}`}
              footnote={money.change === null ? `${formatGHS(money.net)} after expenses` : undefined}
              loading={loading}
            />
            <StatCard label="Highest attendance" value={(services.best?.total ?? 0).toLocaleString()} icon={ChartNoAxesColumn} tone="brand" footnote={services.best ? formatServiceDay(services.best.day) : 'No services recorded'} loading={loading} />
            <StatCard label="Service days" value={services.count.toLocaleString()} icon={CalendarDays} footnote={`${services.average.toLocaleString()} people on average`} loading={loading} />
            <StatCard label="New members" value={growth.newMembers.toLocaleString()} icon={UserPlus} tone="warning" footnote={plural(growth.firstTime, 'first-time visitor')} loading={loading} />
          </div>

          {loading ? <Skeleton variant="rounded" height={320} sx={{ borderRadius: 'var(--radius-md)' }} /> : (
            <>
              <TopAttendance people={people} serviceDays={services.count} />
              <Section title={review.branches.length > 1 ? 'By branch' : review.branches[0]} padding="none">
                <DataList columns={BRANCH_COLUMNS} rows={branchRows} getRowId={(b) => b.name} ariaLabel="Results by branch" />
              </Section>
              <Section title="Income vs expenses" description={`January to December ${year}`}>
                <Suspense fallback={<Skeleton variant="rounded" height={260} />}>
                  <FinancialChart data={money.months} />
                </Suspense>
              </Section>
            </>
          )}
        </div>
      )}

      {playing && !loading && !empty && <YearStory review={review} onClose={close} onSaveImage={saveImage} />}
    </>
  );
};

export default YearInReview;
