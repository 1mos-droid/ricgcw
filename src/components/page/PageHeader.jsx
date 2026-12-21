import React from 'react';
import { Link } from 'react-router-dom';
import { Box } from '@mui/material';
import { ChevronRight } from 'lucide-react';
import './page.css';

/**
 * Top of every page: optional breadcrumbs, the page title (the only h1),
 * a one-line description, right-aligned actions (they wrap under the title
 * below md) and an optional tab row.
 */
export default function PageHeader({ title, description, actions, breadcrumbs, meta, tabs, sx, className = '' }) {
  return (
    <Box component="header" className={`pg-header ${className}`.trim()} sx={sx}>
      {breadcrumbs?.length > 0 && (
        <nav aria-label="Breadcrumb">
          <ol className="pg-crumbs">
            {breadcrumbs.map((crumb, index) => {
              const last = index === breadcrumbs.length - 1;
              return (
                <li key={`${crumb.label}-${index}`}>
                  {crumb.to && !last
                    ? <Link to={crumb.to}>{crumb.label}</Link>
                    : <span aria-current={last ? 'page' : undefined}>{crumb.label}</span>}
                  {!last && <ChevronRight size={13} strokeWidth={1.75} aria-hidden="true" />}
                </li>
              );
            })}
          </ol>
        </nav>
      )}
      <div className="pg-header-row">
        <div className="pg-header-text">
          <div className="pg-title-line">
            <h1 className="pg-title">{title}</h1>
            {meta}
          </div>
          {description && <p className="pg-description">{description}</p>}
        </div>
        {actions && <div className="pg-actions">{actions}</div>}
      </div>
      {tabs && <div className="pg-tabs">{tabs}</div>}
    </Box>
  );
}
