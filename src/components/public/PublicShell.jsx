import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import './public.css';

const LINKS = [
  { to: '/checkin', label: 'Check in' },
  { to: '/welcome', label: 'Connect card' },
  { to: '/join', label: 'Become a member' },
];

/**
 * Branded frame for the public pages (/checkin, /join, /welcome): sticky
 * church header, one mobile-first column and a small footer.
 *
 * @param {object} props
 * @param {React.ReactNode} props.children
 * @param {React.ReactNode} [props.aside] - Small item on the right of the header.
 */
const PublicShell = ({ children, aside }) => {
  const { pathname } = useLocation();
  return (
    <div className="pub">
      <header className="pub-header">
        <div className="pub-header-inner">
          <div className="pub-brand">
            <img src="/ricgcw.png" alt="" />
            <span className="pub-brand-text">
              <strong>Rhema Inner Court Gospel Church</strong>
              <span>Word Assembly</span>
            </span>
          </div>
          {aside && <div className="pub-header-aside">{aside}</div>}
        </div>
      </header>
      <main className="pub-main">{children}</main>
      <footer className="pub-footer">
        <div className="pub-footer-inner">
          <nav aria-label="Church pages">
            {LINKS.map((l) => (
              <Link key={l.to} to={l.to} aria-current={pathname === l.to ? 'page' : undefined}>{l.label}</Link>
            ))}
            <Link to="/privacy-policy">Privacy</Link>
          </nav>
          <span>RICGCW</span>
        </div>
      </footer>
    </div>
  );
};

export default PublicShell;
