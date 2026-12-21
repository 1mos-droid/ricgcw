import React from 'react';
import './page.css';

/**
 * Titled group of form fields laid out in a 1- or 2-column grid (1 column on
 * phones). Give a child `className="pg-span-full"` or
 * `sx={{ gridColumn: '1 / -1' }}` to span the full width.
 */
export default function FormSection({ title, description, columns = 2, children, className = '' }) {
  return (
    <section className={`pg-form-section ${className}`.trim()}>
      {(title || description) && (
        <div className="pg-form-head">
          {title && <h3 className="pg-form-title">{title}</h3>}
          {description && <p className="pg-form-description">{description}</p>}
        </div>
      )}
      <div className="pg-form-grid" data-columns={columns}>{children}</div>
    </section>
  );
}
