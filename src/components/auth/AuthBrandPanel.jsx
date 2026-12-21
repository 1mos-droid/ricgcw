import React from 'react';
import './auth.css';

/**
 * Brand panel for the sign-in screen: the church interior photo with a
 * neutral fade for legible copy. Collapses to a compact header on phones.
 */
export default function AuthBrandPanel() {
  return (
    <aside className="auth2-brand" aria-label="Rhema Inner Court Gospel Church">
      <div className="auth2-photo" aria-hidden="true" />
      <div className="auth2-mark">
        <img src="/ricgcw.png" alt="" width="40" height="40" />
        <span>RICGCW<small>Church workspace</small></span>
      </div>
      <div className="auth2-copy">
        <span className="auth2-kicker"><i aria-hidden="true" />Word Assembly Worldwide</span>
        <p className="auth2-name">Rhema Inner Court Gospel Church</p>
        <p className="auth2-line">Welcome home. Every person, every service and every ministry, cared for in one place.</p>
      </div>
      <div className="auth2-foot">
        <span>Let all things be done decently and in order. 1 Corinthians 14:40</span>
        <span>{new Date().getFullYear()}</span>
      </div>
    </aside>
  );
}
