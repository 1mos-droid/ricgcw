import React, { lazy, Suspense, useState, useEffect, useCallback, useMemo, useDeferredValue } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box, Button, ListItemIcon, Menu, MenuItem, Skeleton, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { ArrowDownLeft, ArrowUpRight, Download, FileSpreadsheet, FileText, PenLine, Plus, Receipt, Scale } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { storage } from '../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { safeParseDate } from '../utils/dateUtils';
import { getCurrentYear, listYears, rangeToYear, yearToRange } from '../utils/yearUtils';
import PageHeader from '../components/page/PageHeader';
import Toolbar from '../components/page/Toolbar';
import Section from '../components/page/Section';
import StatCard from '../components/page/StatCard';
import StatusChip from '../components/page/StatusChip';
import EmptyState from '../components/page/EmptyState';
import TransactionsTable from '../components/finance/TransactionsTable';
import TransactionDialog from '../components/finance/TransactionDialog';
import CustodyQueue from '../components/finance/CustodyQueue';
import {
  BRANCHES, DATE_RANGES, evaluateBatch, filterTransactions, formatGHS, formatGHSCompact, getRangeLabel, isCustodyBatch, monthlySeries, percentChange, summarise, yearSeries,
} from '../components/finance/financeUtils';
import '../components/finance/finance.css';
import {
  recordTransaction,
  updateTransaction,
  deleteTransaction,
  getTransactions,
} from '../services/financialService';

// Recharts is heavy: load the chart after the numbers are on screen.
const FinancialChart = lazy(() => import('../components/FinancialChart'));

const ICON = { size: 18, strokeWidth: 1.75 };
// Same roles as the /financials route guard and isStaff() in firestore.rules.
const LEDGER_EDITOR_ROLES = ['developer', 'admin', 'branch_admin'];

// Small KPI tiles show a compact figure; the full amount is in the tooltip.
const money = (value) => <span title={formatGHS(value)}>{formatGHSCompact(value)}</span>;

const Financials = () => {
  const { filterData, showNotification, showConfirmation, userBranch, isBranchRestricted } = useWorkspace();
  const { hasRole } = useAuth();
  const canRecord = hasRole(LEDGER_EDITOR_ROLES);
  const [searchParams, setSearchParams] = useSearchParams();

  // --- STATE ---
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [openLogDialog, setOpenLogDialog] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(isBranchRestricted ? userBranch : null);
  const [editingTransaction, setEditingTransaction] = useState(null);
  // The ledger starts each 1 January from zero; past years stay in the period select.
  const currentRange = yearToRange(getCurrentYear());
  const [range, setRange] = useState(currentRange);
  const [fund, setFund] = useState('all');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [exportAnchorEl, setExportAnchorEl] = useState(null);

  // --- FETCH DATA ---
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const result = await getTransactions();
      if (result.success) {
        // Newest first
        const sortedTx = (result.data || []).sort((a, b) => safeParseDate(b.date) - safeParseDate(a.date));
        setTransactions(sortedTx);
      } else {
        showNotification(result.error || 'Failed to sync financial data.', 'error');
      }
    } catch (err) {
      console.error('Finance Sync Error:', err);
      showNotification('Failed to sync financial data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showNotification]);

  useEffect(() => {
    document.title = 'Finance | RICGCW';
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // --- ACTIONS ---
  const handleSaveTransaction = async ({ amount, description, type, category, date, receiptFile, receiptUrl }) => {
    if (!amount || isNaN(amount) || Number(amount) <= 0) {
      showNotification('Please enter a valid amount.', 'warning');
      return false;
    }
    if (!description.trim()) {
      showNotification('Please provide a description.', 'warning');
      return false;
    }

    try {
      let finalReceiptUrl = receiptUrl;
      if (receiptFile) {
        const fileExt = receiptFile.name.split('.').pop();
        const fileName = `receipts/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const fileRef = ref(storage, fileName);
        await uploadBytes(fileRef, receiptFile);
        finalReceiptUrl = await getDownloadURL(fileRef);
      }

      const txData = {
        amount: Number(amount),
        description,
        type,
        category,
        date: new Date(date).toISOString(),
        receiptUrl: finalReceiptUrl || null,
        updatedAt: new Date().toISOString(),
      };

      if (editingTransaction) {
        const result = await updateTransaction(editingTransaction.id, txData);
        if (!result.success) throw new Error(result.error);
        showNotification('Transaction updated successfully.', 'success');
      } else {
        const result = await recordTransaction({ ...txData, createdAt: new Date().toISOString() });
        if (!result.success) throw new Error(result.error);
        showNotification('Transaction recorded successfully.', 'success');
      }

      await fetchData();
      setOpenLogDialog(false);
      setEditingTransaction(null);
      return true;
    } catch (error) {
      console.error('Transaction Error:', error);
      showNotification(editingTransaction ? 'Failed to update transaction.' : 'Failed to log transaction.', 'error');
      return false;
    }
  };

  const openNew = () => { setEditingTransaction(null); setOpenLogDialog(true); };

  // Deep link from dashboard quick actions: /financials?action=new
  useEffect(() => {
    if (searchParams.get('action') !== 'new') return;
    if (canRecord) { setEditingTransaction(null); setOpenLogDialog(true); }
    const next = new URLSearchParams(searchParams);
    next.delete('action');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, canRecord]);

  const handleEditClick = useCallback((tx) => {
    setEditingTransaction(tx);
    setOpenLogDialog(true);
  }, []);

  const handleDeleteTransaction = useCallback((id) => {
    showConfirmation({
      title: 'Delete Transaction',
      message: 'Permanently delete this record?',
      onConfirm: async () => {
        try {
          const result = await deleteTransaction(id);
          if (!result.success) throw new Error(result.error);
          await fetchData();
          showNotification('Deleted.', 'success');
        } catch (error) {
          console.error('Delete Transaction Error:', error);
          showNotification('Delete failed.', 'error');
        }
      },
    });
  }, [showConfirmation, fetchData, showNotification]);

  // --- DERIVED ---
  const scopedTx = useMemo(() => filterData(transactions), [transactions, filterData]);

  const filteredTx = useMemo(
    () => filterTransactions(scopedTx, { branch: selectedLocation, type: activeTab, range, fund, query: deferredQuery }),
    [scopedTx, selectedLocation, activeTab, range, fund, deferredQuery],
  );

  // Chart + trends follow branch/fund/search and always show both series: the
  // whole of a past year, otherwise the last six months.
  const trendTx = useMemo(
    () => filterTransactions(scopedTx, { branch: selectedLocation, fund, query: deferredQuery }),
    [scopedTx, selectedLocation, fund, deferredQuery],
  );
  const years = useMemo(() => listYears(scopedTx.map((t) => t.date)), [scopedTx]);
  const pastYear = range !== currentRange ? rangeToYear(range) : null;
  const rangeLabel = getRangeLabel(range);
  const series = useMemo(
    () => (pastYear ? yearSeries(trendTx, pastYear) : monthlySeries(trendTx, { months: 6 })),
    [trendTx, pastYear],
  );

  const stats = useMemo(() => summarise(filteredTx), [filteredTx]);

  const batches = useMemo(
    () => scopedTx.filter(isCustodyBatch).map(evaluateBatch),
    [scopedTx],
  );
  const pendingCount = useMemo(() => batches.filter((b) => !b.valid).length, [batches]);

  const funds = useMemo(
    () => [...new Set(scopedTx.map((t) => t.givingType).filter(Boolean))].sort(),
    [scopedTx],
  );

  const [thisMonth, lastMonth] = [series[series.length - 1], series[series.length - 2]];
  // Inside a year, the tiles stay inside it: January is never measured against
  // last December, and the sparklines start with the year.
  const selectedYear = rangeToYear(range);
  const inPeriod = (month) => !selectedYear || Boolean(month?.key.startsWith(String(selectedYear)));
  const comparable = !pastYear && inPeriod(lastMonth);
  const monthDelta = (key) => (comparable ? percentChange(thisMonth?.[key], lastMonth?.[key]) ?? undefined : undefined);
  const spark = (key) => series.filter(inPeriod).map((m) => m[key]);
  const isFiltered = Boolean(query.trim()) || activeTab !== 'all' || range !== currentRange || fund !== 'all' || (!isBranchRestricted && selectedLocation);
  const clearFilters = () => {
    setQuery(''); setActiveTab('all'); setRange(currentRange); setFund('all');
    if (!isBranchRestricted) setSelectedLocation(null);
  };

  const handleExport = async (formatType) => {
    setExportAnchorEl(null);
    const data = filteredTx;
    if (data.length === 0) {
      showNotification('Nothing to export for these filters.', 'info');
      return;
    }
    const fileName = `financial_report_${rangeLabel.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}`;
    try {
      const { exportFinancePdf, exportFinanceXlsx } = await import('../components/finance/exportFinance');
      if (formatType === 'pdf') await exportFinancePdf(data, { scope: `${selectedLocation || 'All Branches'}, ${rangeLabel}`, fileName });
      else await exportFinanceXlsx(data, { fileName });
      showNotification(`Financial report exported as ${formatType.toUpperCase()}`);
    } catch (err) {
      console.error('Finance Export Error:', err);
      showNotification('Export failed. Please try again.', 'error');
    }
  };

  const custody = <CustodyQueue batches={batches} />;
  // Batches sit beside the chart once everything is signed; pending ones lead above it.
  const sideCustody = pendingCount === 0 && batches.length > 0;
  const scrollToCustody = () => document.getElementById('custody')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pb: 6 }}>
      <PageHeader
        title="Finance"
        description="Money in, money out, and deposits that need two signatures."
        meta={pendingCount > 0 && <StatusChip tone="warning" label={`${pendingCount} awaiting signature`} />}
        actions={(
          <>
            <TextField
              select
              fullWidth={false}
              size="small"
              value={range}
              onChange={(e) => setRange(e.target.value)}
              slotProps={{ select: { SelectDisplayProps: { 'aria-label': 'Period' } } }}
              sx={{ width: 'auto', minWidth: 140 }}
            >
              {years.map((y) => <MenuItem key={y} value={yearToRange(y)}>{y}</MenuItem>)}
              {DATE_RANGES.map((r, i) => (
                <MenuItem key={r.value} value={r.value} sx={i === 0 ? { borderTop: '1px solid var(--border-color)' } : undefined}>{r.label}</MenuItem>
              ))}
            </TextField>
            <Button variant="outlined" color="inherit" startIcon={<Download {...ICON} />} onClick={(e) => setExportAnchorEl(e.currentTarget)} aria-haspopup="menu">
              Export
            </Button>
            <Menu anchorEl={exportAnchorEl} open={Boolean(exportAnchorEl)} onClose={() => setExportAnchorEl(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
              <MenuItem onClick={() => handleExport('pdf')}>
                <ListItemIcon><FileText size={16} strokeWidth={1.75} /></ListItemIcon>
                <Typography variant="body2">PDF report</Typography>
              </MenuItem>
              <MenuItem onClick={() => handleExport('excel')}>
                <ListItemIcon><FileSpreadsheet size={16} strokeWidth={1.75} /></ListItemIcon>
                <Typography variant="body2">Excel spreadsheet</Typography>
              </MenuItem>
            </Menu>
            <Button variant="contained" startIcon={<Plus {...ICON} />} onClick={openNew}>
              Record transaction
            </Button>
          </>
        )}
      />

      <div className="fin-kpis">
        <StatCard
          label="Income"
          value={money(stats.income)}
          icon={ArrowDownLeft}
          tone="success"
          loading={loading}
          spark={spark('income')}
          delta={monthDelta('income')}
          deltaLabel={comparable ? 'this month' : undefined}
          footnote={`${rangeLabel} · ${stats.incomeCount} records`}
        />
        <StatCard
          label="Expenses"
          value={money(stats.expense)}
          icon={ArrowUpRight}
          tone="danger"
          loading={loading}
          invertDelta
          spark={spark('expense')}
          delta={monthDelta('expense')}
          deltaLabel={comparable ? 'this month' : undefined}
          footnote={`${rangeLabel} · ${stats.expenseCount} records`}
        />
        <StatCard
          label="Net"
          value={money(stats.balance)}
          icon={Scale}
          tone="brand"
          loading={loading}
          spark={spark('net')}
          footnote={rangeLabel}
        />
        <StatCard
          label="Awaiting signatures"
          value={String(pendingCount)}
          icon={PenLine}
          tone={pendingCount > 0 ? 'warning' : 'default'}
          loading={loading}
          footnote={pendingCount > 0 ? 'Review deposit batches' : `${batches.length} batches all dual-signed`}
          onClick={scrollToCustody}
        />
      </div>

      {!loading && pendingCount > 0 && custody}

      <div className="fin-main" data-solo={sideCustody || loading ? undefined : 'true'}>
        <Section title="Income vs expenses" description={pastYear ? `January to December ${pastYear}` : 'Last six months'}>
          <Suspense fallback={<Skeleton variant="rounded" height={260} />}>
            <FinancialChart data={series} loading={loading} />
          </Suspense>
        </Section>
        {loading && <Skeleton variant="rounded" height="100%" sx={{ minHeight: 320, borderRadius: 'var(--radius-md)' }} />}
        {!loading && sideCustody && custody}
      </div>

      {!loading && batches.length === 0 && custody}

      <Toolbar
        search={{ value: query, onChange: setQuery, placeholder: 'Search description, giver or branch' }}
        filters={(
          <>
            <ToggleButtonGroup size="small" exclusive value={activeTab} onChange={(_, next) => next && setActiveTab(next)} aria-label="Transaction type">
              <ToggleButton value="all">All</ToggleButton>
              <ToggleButton value="income">Income</ToggleButton>
              <ToggleButton value="expense">Expenses</ToggleButton>
            </ToggleButtonGroup>
            {funds.length > 0 && (
              <TextField select size="small" value={fund} onChange={(e) => setFund(e.target.value)} aria-label="Fund" sx={{ minWidth: 140 }}>
                <MenuItem value="all">All funds</MenuItem>
                {funds.map((f) => <MenuItem key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</MenuItem>)}
              </TextField>
            )}
            {!isBranchRestricted && (
              <TextField
                select
                size="small"
                value={selectedLocation || 'all'}
                onChange={(e) => setSelectedLocation(e.target.value === 'all' ? null : e.target.value)}
                aria-label="Branch"
                sx={{ minWidth: 140 }}
              >
                <MenuItem value="all">All branches</MenuItem>
                {BRANCHES.map((b) => <MenuItem key={b} value={b}>{b}</MenuItem>)}
              </TextField>
            )}
          </>
        )}
      />

      <Section
        title="Transactions"
        description={loading ? 'Loading…' : `${rangeLabel} · ${filteredTx.length} ${filteredTx.length === 1 ? 'record' : 'records'}${isBranchRestricted ? ` in ${userBranch}` : ''}`}
        padding="none"
      >
        <TransactionsTable
          rows={filteredTx}
          loading={loading}
          onEdit={handleEditClick}
          onDelete={handleDeleteTransaction}
          empty={isFiltered ? (
            <EmptyState
              compact
              icon={Receipt}
              title="No transactions match"
              description="Try another period or clear the filters."
              action={<Button variant="outlined" color="inherit" onClick={clearFilters}>Clear filters</Button>}
            />
          ) : (
            <EmptyState
              icon={Receipt}
              title={years.length > 1 ? `Nothing recorded in ${rangeLabel} yet` : 'No transactions recorded'}
              description={years.length > 1 ? 'Each year starts fresh. Pick an earlier year at the top of the page to see its records.' : 'Record income or an expense to start the ledger.'}
              action={<Button variant="contained" startIcon={<Plus {...ICON} />} onClick={openNew}>Record transaction</Button>}
            />
          )}
        />
      </Section>

      <TransactionDialog
        open={openLogDialog}
        onClose={() => setOpenLogDialog(false)}
        transaction={editingTransaction}
        onSubmit={handleSaveTransaction}
        isBranchRestricted={isBranchRestricted}
        userBranch={userBranch}
      />
    </Box>
  );
};

export default Financials;
