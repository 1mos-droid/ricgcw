import React from 'react';
import './content.css';

/**
 * Calm, centred full-page state (maintenance, verify email, confirmations).
 * `underBar` sizes it to sit below PublicBar. `embedded` drops the full-height tinted backdrop for use inside the app shell.
 */
export default function StatePage({ icon: Icon, tone = 'brand', title, children, actions, footer, underBar = false, embedded = false, wide = false }) {
  const Root = embedded ? 'div' : 'main';
  return (
    <Root className="ct-state" data-embedded={embedded} data-under-bar={underBar}>
      <div className="ct-state-card" data-wide={wide}>
        {Icon && <span className="ct-state-icon" data-tone={tone} aria-hidden="true"><Icon size={24} strokeWidth={1.75} /></span>}
        <h1>{title}</h1>
        {children}
        {actions && <div className="ct-state-actions">{actions}</div>}
        {footer && <p className="ct-state-foot">{footer}</p>}
      </div>
    </Root>
  );
}
