import React, { useId } from 'react';
import { MenuItem, Select, useTheme } from '@mui/material';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import Section from '../page/Section';

// Compact custom tooltip: label + mono value, no recharts chrome.
export const ChartTooltip = ({ active, payload, label, formatter }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-raised)', border: '1px solid var(--border-color)', borderRadius: 10, padding: '8px 10px', boxShadow: 'var(--shadow-overlay)', fontSize: 12.5, minWidth: 120 }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: entry.color }} />
          <span className="mono" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatter ? formatter(entry.value) : entry.value}</span>
        </div>
      ))}
    </div>
  );
};

const TrendChartCard = ({
  title,
  data = [],
  dataKey = 'value',
  xKey = 'name',
  filterValue = '30d',
  onFilterChange,
  filterOptions = [
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'This month' },
    { value: '90d', label: 'Last quarter' },
  ],
}) => {
  const theme = useTheme();
  const gradientId = useId();
  const color = theme.palette.primary.main;
  const tick = { fill: theme.palette.text.disabled, fontSize: 11.5, fontFamily: 'var(--font-figures)' };

  return (
    <Section
      title={title}
      sx={{ height: '100%', display: 'flex', flexDirection: 'column', '& .pg-section-body': { flex: 1, display: 'flex', flexDirection: 'column' } }}
      actions={(
        <Select size="small" value={filterValue || '30d'} onChange={(e) => onFilterChange && onFilterChange(e.target.value)} inputProps={{ 'aria-label': `${title} range` }}>
          {filterOptions.map((opt) => <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>)}
        </Select>
      )}
    >
      <div style={{ flex: 1, minHeight: 240, width: '100%', minWidth: 0 }}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart data={data} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.24} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey={xKey} axisLine={false} tickLine={false} tick={tick} dy={8} />
            <YAxis axisLine={false} tickLine={false} tick={tick} width={44} />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: theme.palette.divider, strokeWidth: 1 }} />
            <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} fill={`url(#${gradientId})`} activeDot={{ r: 4, strokeWidth: 2, stroke: theme.palette.background.paper }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Section>
  );
};

export default TrendChartCard;
