import React, { useEffect, useMemo, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import PageHeader from '../components/page/PageHeader';
import ReportControls from '../components/reports/ReportControls';
import ReportPreview from '../components/reports/ReportPreview';
import useReportSources from '../components/reports/useReportSources';
import { buildReport } from '../components/reports/reportData';
import { listYears } from '../utils/yearUtils';
import '../components/reports/reports.css';

/**
 * Report builder: choose type, date range and branch, check the live
 * preview, then export to PDF or Excel (libraries load on demand).
 */
const Reports = () => {
  const { showNotification, isBranchRestricted, userBranch } = useWorkspace();
  const now = new Date();

  const [type, setType] = useState('general');
  const [branch, setBranch] = useState(isBranchRestricted ? userBranch : 'all');
  const [range, setRange] = useState({ preset: 'this_year', month: now.getMonth(), year: now.getFullYear(), from: '', to: '' });
  const [generating, setGenerating] = useState(false);

  const { sources, loading } = useReportSources(showNotification);

  useEffect(() => {
    document.title = 'Reports | RICGCW';
  }, []);

  const effectiveBranch = isBranchRestricted ? userBranch : branch;
  const report = useMemo(
    () => buildReport(sources, { type, branch: effectiveBranch, range }),
    [sources, type, effectiveBranch, range],
  );
  const years = useMemo(() => listYears([
    ...sources.transactions.map((t) => t.date),
    ...sources.attendance.map((a) => a.date),
    ...sources.members.map((m) => m.createdAt),
  ]), [sources]);
  const branchLabel = effectiveBranch === 'all' ? 'All branches' : effectiveBranch;

  const handleExport = async (format) => {
    if (report.isEmpty) {
      showNotification('No data found for the selected criteria.', 'warning');
      return;
    }
    setGenerating(format);
    try {
      const { buildFileName, exportPdf, exportXlsx } = await import('../components/reports/exportReport');
      const fileName = buildFileName({ type, branch: effectiveBranch, fileLabel: report.bounds.fileLabel });
      if (format === 'pdf') await exportPdf(report, { branchLabel, fileName });
      else await exportXlsx(report, { fileName });
      showNotification(`${type.charAt(0).toUpperCase() + type.slice(1)} report generated.`);
    } catch (error) {
      console.error('Report export error:', error);
      showNotification('Failed to generate report.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <>
      <PageHeader title="Reports" description="Build a report, check the preview, then download it." />
      <div className="rp-layout">
        <div className="rp-sticky">
          <ReportControls
            type={type}
            onType={setType}
            range={range}
            onRange={setRange}
            branch={effectiveBranch}
            onBranch={setBranch}
            branchLocked={Boolean(isBranchRestricted)}
            years={years}
          />
        </div>
        <ReportPreview report={report} loading={loading} generating={generating} onExport={handleExport} branchLabel={branchLabel} />
      </div>
    </>
  );
};

export default Reports;
