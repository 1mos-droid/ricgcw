import React from 'react';
import { Box } from '@mui/material';
import './page.css';

/**
 * Bordered card that groups related content. `padding="none"` keeps the body
 * flush (for DataList / lists) and puts a divider under the header.
 */
export default function Section({ title, description, actions, padding = 'md', children, sx, className = '', id, component = 'section' }) {
  const hasHead = Boolean(title || description || actions);
  return (
    <Box component={component} id={id} className={`pg-section ${className}`.trim()} data-padding={padding} sx={sx}>
      {hasHead && (
        <div className="pg-section-head">
          <div className="pg-section-head-text">
            {title && <h2 className="pg-section-title">{title}</h2>}
            {description && <p className="pg-section-description">{description}</p>}
          </div>
          {actions && <div className="pg-section-actions">{actions}</div>}
        </div>
      )}
      <div className="pg-section-body">{children}</div>
    </Box>
  );
}
