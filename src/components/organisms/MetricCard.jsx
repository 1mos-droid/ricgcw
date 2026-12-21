import React from 'react';
import StatCard from '../page/StatCard';

/**
 * Legacy KPI card API, rendered with the shared StatCard.
 * trend: 'up' | 'down'; trendValue: percent number (sign is taken from trend).
 */
export default function MetricCard({ title, value, icon, trend, trendValue, trendLabel = 'from last week', spark, tone = 'brand', loading, onClick }) {
  const numeric = trendValue != null && trendValue !== '' ? Math.abs(Number(trendValue)) : null;
  const delta = numeric != null && Number.isFinite(numeric) ? (trend === 'down' ? -numeric : numeric) : undefined;
  return (
    <StatCard
      label={title}
      value={value}
      icon={icon}
      delta={delta}
      deltaLabel={trendLabel}
      spark={spark}
      tone={tone}
      loading={loading}
      onClick={onClick}
    />
  );
}
