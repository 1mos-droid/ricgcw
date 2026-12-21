import React, { useId, useMemo } from 'react';
import { Skeleton } from '@mui/material';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import './page.css';

const Sparkline = ({ points }) => {
  const gradientId = useId();
  const path = useMemo(() => {
    const values = points.map(Number).filter(Number.isFinite);
    if (values.length < 2) return null;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const coords = values.map((v, i) => [(i / (values.length - 1)) * 100, 34 - ((v - min) / range) * 30]);
    const line = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
    return { line, area: `${line} L100,36 L0,36 Z` };
  }, [points]);
  if (!path) return null;
  return (
    <svg className="pg-stat-spark" viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path.area} fill={`url(#${gradientId})`} />
      <path d={path.line} fill="none" stroke="currentColor" strokeWidth="1.75" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
};

const formatDelta = (delta) => {
  const rounded = Math.abs(delta) >= 10 ? Math.round(delta) : Math.round(delta * 10) / 10;
  return `${delta > 0 ? '+' : ''}${rounded}%`;
};

/**
 * KPI tile: label, big mono value, optional delta chip (percent), sparkline,
 * icon and footnote. Renders as a button when `onClick` is given.
 * `delta` colouring assumes "up is good"; pass `invertDelta` for costs.
 */
export default function StatCard({
  label,
  value,
  delta,
  deltaLabel,
  icon: Icon,
  footnote,
  spark,
  loading = false,
  tone = 'default',
  onClick,
  invertDelta = false,
  className = '',
}) {
  const hasDelta = typeof delta === 'number' && Number.isFinite(delta);
  const direction = !hasDelta || delta === 0 ? 'flat' : delta > 0 ? 'up' : 'down';
  const goodBad = direction === 'flat' ? 'flat' : (direction === 'up') !== invertDelta ? 'up' : 'down';
  const DeltaIcon = direction === 'up' ? ArrowUpRight : direction === 'down' ? ArrowDownRight : Minus;
  const Root = onClick ? 'button' : 'div';

  return (
    <Root className={`pg-stat ${className}`.trim()} data-tone={tone} onClick={onClick} type={onClick ? 'button' : undefined} aria-busy={loading || undefined}>
      <div className="pg-stat-head">
        <span className="pg-stat-label">{label}</span>
        {Icon && (
          <span className="pg-stat-icon" aria-hidden="true">
            {React.isValidElement(Icon) ? Icon : <Icon size={16} strokeWidth={1.75} />}
          </span>
        )}
      </div>
      {loading ? (
        <>
          <Skeleton variant="rounded" width="55%" height={34} />
          <Skeleton variant="text" width="40%" />
        </>
      ) : (
        <>
          <div className="pg-stat-body">
            <span className="pg-stat-value">{value ?? '—'}</span>
            {Array.isArray(spark) && spark.length > 1 && <Sparkline points={spark} />}
          </div>
          {(hasDelta || deltaLabel || footnote) && (
            <div className="pg-stat-foot">
              {hasDelta && (
                <span className="pg-delta" data-trend={goodBad}>
                  <DeltaIcon size={12} strokeWidth={2.25} aria-hidden="true" />
                  {formatDelta(delta)}
                </span>
              )}
              {deltaLabel && <span>{deltaLabel}</span>}
              {footnote && <span>{footnote}</span>}
            </div>
          )}
        </>
      )}
    </Root>
  );
}
