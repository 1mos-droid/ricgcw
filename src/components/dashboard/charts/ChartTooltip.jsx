import React from 'react';

/**
 * Recharts tooltip content in the Sanctuary style: a small raised card with
 * the x label, then one row per series (swatch, name, mono value).
 * `formatValue(value, key)` formats each figure.
 */
export default function ChartTooltip({ active, payload, label, formatValue = (v) => Number(v || 0).toLocaleString(), labelFormatter }) {
  if (!active || !payload || payload.length === 0) return null;
  const title = labelFormatter ? labelFormatter(label, payload) : label;
  return (
    <div className="dbc-tooltip" role="status">
      {title && <div className="dbc-tooltip-title">{title}</div>}
      {payload.map((item) => (
        <div className="dbc-tooltip-row" key={item.dataKey}>
          <span className="dbc-swatch" style={{ background: item.color || item.stroke || item.fill }} aria-hidden="true" />
          <span className="dbc-tooltip-name">{item.name}</span>
          <span className="dbc-tooltip-value">{formatValue(item.value, item.dataKey)}</span>
        </div>
      ))}
    </div>
  );
}
