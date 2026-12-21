import React from 'react';
import './content.css';

/**
 * Single-select pill filter row (radio semantics) for Toolbar `filters`.
 * @param {{ options: { value: string, label: string, count?: number }[], value: string, onChange: (value: string) => void, label?: string }} props
 */
export default function FilterPills({ options, value, onChange, label = 'Filter' }) {
  return (
    <div className="ct-pills" role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            className="ct-pill"
            data-active={active}
            onClick={() => onChange(option.value)}
          >
            {option.label}
            {typeof option.count === 'number' && <span className="ct-pill-count mono">{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
