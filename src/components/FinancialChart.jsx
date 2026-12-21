import React, { useId } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Skeleton, useTheme } from '@mui/material';
import { ChartArea } from 'lucide-react';
import EmptyState from './page/EmptyState';
import './finance/finance.css';

const FALLBACK = ['#5B4BDB', '#F2B33D', '#14B8A6', '#F43F5E', '#64748B'];

const money = (value) => `GHC ${Number(value || 0).toLocaleString()}`;
const compact = (value) => (Math.abs(value) >= 1000 ? `${Math.round(value / 100) / 10}k` : String(value));

const ChartTooltip = ({ active, payload, label, colors }) => {
  const [INCOME, EXPENSE] = colors;
  if (!active || !payload?.length) return null;
  const income = payload.find((p) => p.dataKey === 'income')?.value || 0;
  const expense = payload.find((p) => p.dataKey === 'expense')?.value || 0;
  return (
    <div className="fin-tooltip">
      <div className="fin-tooltip-title">{payload[0]?.payload?.tooltipLabel || label}</div>
      <div className="fin-tooltip-row"><span><i style={{ background: INCOME }} />Income</span><b>{money(income)}</b></div>
      <div className="fin-tooltip-row"><span><i style={{ background: EXPENSE }} />Expenses</span><b>{money(expense)}</b></div>
      <div className="fin-tooltip-row"><span>Net</span><b>{money(income - expense)}</b></div>
    </div>
  );
};

/**
 * Income vs expense area chart. `data`: [{ label, income, expense, tooltipLabel? }].
 */
const FinancialChart = ({ data, loading, height = 260 }) => {
  const id = useId().replace(/:/g, '');
  const theme = useTheme();
  const series = theme.palette.chart || FALLBACK;
  const INCOME = series[0];
  const EXPENSE = series[3];

  if (loading) return <Skeleton variant="rounded" height={height} sx={{ borderRadius: 'var(--radius-md)' }} />;

  const hasData = Array.isArray(data) && data.some((d) => d.income || d.expense);
  if (!hasData) {
    return <EmptyState compact icon={ChartArea} title="No money movement yet" description="Income and expenses will chart here as they are recorded." />;
  }

  return (
    <div className="fin-chart">
      <div className="fin-chart-legend" aria-hidden="true">
        <span><i style={{ background: INCOME }} />Income</span>
        <span><i style={{ background: EXPENSE }} />Expenses</span>
      </div>
      <div style={{ position: 'relative', flex: 1, width: '100%', minHeight: height, minWidth: 0 }} role="img" aria-label="Income and expenses by month">
        <div style={{ position: 'absolute', inset: 0 }}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart data={data} margin={{ top: 12, right: 4, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={`inc-${id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={INCOME} stopOpacity={0.22} />
                <stop offset="100%" stopColor={INCOME} stopOpacity={0} />
              </linearGradient>
              <linearGradient id={`exp-${id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={EXPENSE} stopOpacity={0.12} />
                <stop offset="100%" stopColor={EXPENSE} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: theme.palette.text.secondary, fontSize: 12 }} dy={8} />
            <YAxis axisLine={false} tickLine={false} width={44} tick={{ fill: theme.palette.text.secondary, fontSize: 11, fontFamily: 'var(--font-figures)' }} tickFormatter={compact} />
            <Tooltip content={<ChartTooltip colors={[INCOME, EXPENSE]} />} cursor={{ stroke: theme.palette.divider, strokeDasharray: '3 3' }} />
            <Area name="Income" type="monotone" dataKey="income" stroke={INCOME} strokeWidth={2} fill={`url(#inc-${id})`} activeDot={{ r: 4, strokeWidth: 0, fill: INCOME }} isAnimationActive={false} />
            <Area name="Expenses" type="monotone" dataKey="expense" stroke={EXPENSE} strokeWidth={2} fill={`url(#exp-${id})`} activeDot={{ r: 4, strokeWidth: 0, fill: EXPENSE }} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default FinancialChart;
