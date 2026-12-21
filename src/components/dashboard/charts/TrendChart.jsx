import React, { useId } from 'react';
import { useTheme } from '@mui/material';
import {
  ResponsiveContainer, ComposedChart, Area, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import ChartTooltip from './ChartTooltip';
import { getChartColors, compactNumber } from './chartColors';
import '../dashboard.css';

/**
 * One-axis trend chart. Each series is `{ key, name, type: 'area'|'line'|'bar' }`
 * and takes its colour from the fixed series order (index), so a series keeps
 * its colour whatever else is shown. The first area gets the gradient fill.
 * Renders a legend for two or more series.
 *
 * Lazy-loaded by pages so recharts stays out of the first paint.
 */
export default function TrendChart({
  data,
  xKey = 'label',
  series,
  height = 260,
  formatValue,
  formatAxis = compactNumber,
  ariaLabel = 'Trend chart',
}) {
  const theme = useTheme();
  const colors = getChartColors(theme.palette.mode);
  const gradientId = useId().replace(/:/g, '');
  const colorOf = (s, index) => colors.series[s.colorIndex ?? index] || colors.series[0];

  return (
    <figure className="dbc-figure" aria-label={ariaLabel}>
      {series.length > 1 && (
        <figcaption className="dbc-legend">
          {series.map((s, index) => (
            <span key={s.key} className="dbc-legend-item">
              <span className="dbc-swatch" data-shape={s.type === 'line' ? 'line' : 'block'} style={{ background: colorOf(s, index) }} aria-hidden="true" />
              {s.name}
            </span>
          ))}
        </figcaption>
      )}
      <div style={{ width: '100%', height, minWidth: 0 }}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap="28%">
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colorOf(series[0], 0)} stopOpacity={0.24} />
                <stop offset="100%" stopColor={colorOf(series[0], 0)} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={colors.grid} />
            <XAxis
              dataKey={xKey}
              tickLine={false}
              axisLine={false}
              tick={{ fill: colors.axis, fontSize: 12 }}
              minTickGap={16}
              dy={6}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: colors.axis, fontSize: 12, fontFamily: 'var(--font-figures)' }}
              tickFormatter={formatAxis}
              width={48}
              allowDecimals={false}
            />
            <Tooltip
              content={<ChartTooltip formatValue={formatValue} />}
              cursor={{ stroke: colors.axis, strokeWidth: 1, strokeDasharray: '3 3', fill: theme.palette.action.hover }}
            />
            {series.map((s, index) => {
              const color = colorOf(s, index);
              if (s.type === 'bar') {
                return <Bar key={s.key} dataKey={s.key} name={s.name} fill={color} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />;
              }
              if (s.type === 'line') {
                return (
                  <Line
                    key={s.key}
                    dataKey={s.key}
                    name={s.name}
                    type="monotone"
                    stroke={color}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 2, stroke: colors.surface }}
                    isAnimationActive={false}
                  />
                );
              }
              return (
                <Area
                  key={s.key}
                  dataKey={s.key}
                  name={s.name}
                  type="monotone"
                  stroke={color}
                  strokeWidth={2}
                  fill={index === 0 ? `url(#${gradientId})` : 'transparent'}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: colors.surface }}
                  isAnimationActive={false}
                />
              );
            })}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
