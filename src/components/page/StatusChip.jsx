import React from 'react';
import './page.css';

/**
 * Tinted status pill with an optional leading dot.
 * tone: 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'gold'
 */
export default function StatusChip({ tone = 'neutral', label, dot = true, icon: Icon, className = '', title }) {
  return (
    <span className={`pg-chip ${className}`.trim()} data-tone={tone} title={title}>
      {Icon ? <Icon size={12} strokeWidth={2} aria-hidden="true" /> : dot && <span className="pg-chip-dot" aria-hidden="true" />}
      {label}
    </span>
  );
}
