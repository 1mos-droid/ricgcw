import React, { useId } from 'react';
import { Search, X } from 'lucide-react';
import './page.css';

/**
 * Search + filter row that sits between PageHeader and the content.
 * `search.onChange` receives the string value (not the event). Filters wrap on
 * desktop and become a horizontally scrolling row on phones.
 */
export default function Toolbar({ search, filters, actions, children, className = '' }) {
  const inputId = useId();
  const placeholder = search?.placeholder || 'Search';
  return (
    <div className={`pg-toolbar ${className}`.trim()} role="toolbar" aria-label="Filters">
      {search && (
        <div className="pg-search" role="search">
          <Search size={16} strokeWidth={1.75} aria-hidden="true" />
          <label htmlFor={inputId} className="visually-hidden">{placeholder}</label>
          <input
            id={inputId}
            type="search"
            value={search.value ?? ''}
            placeholder={placeholder}
            onChange={(event) => search.onChange?.(event.target.value)}
            autoComplete="off"
            enterKeyHint="search"
          />
          {search.value && (
            <button type="button" className="pg-search-clear" aria-label="Clear search" onClick={() => search.onChange?.('')}>
              <X size={14} strokeWidth={2} />
            </button>
          )}
        </div>
      )}
      {filters && <div className="pg-toolbar-filters">{filters}</div>}
      {children}
      {actions && <div className="pg-toolbar-actions">{actions}</div>}
    </div>
  );
}
