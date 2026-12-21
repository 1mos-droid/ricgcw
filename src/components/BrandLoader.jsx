import React from 'react';

/**
 * Full-area loading state for auth checks and lazy page chunks.
 * `delayed` waits ~150ms before appearing so fast loads never flash a loader.
 */
export default function BrandLoader({ label = 'Preparing your workspace', delayed = false }) {
  return (
    <div className={`brand-loader${delayed ? ' brand-loader--delayed' : ''}`} role="status" aria-live="polite">
      <div className="brand-loader-mark">
        <img src="/ricgcw.png" alt="" width="32" height="32" />
      </div>
      <div className="brand-loader-track" aria-hidden="true"><span /></div>
      <span className="brand-loader-label">{label}</span>
    </div>
  );
}
