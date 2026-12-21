import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button, IconButton } from '@mui/material';
import { Cookie, X } from 'lucide-react';
import './content/content.css';

const COOKIE_CONSENT_KEY = 'ricgcw_cookie_consent';
const PUBLIC_PATHS = ['/login', '/join', '/checkin', '/welcome', '/privacy-policy', '/privacy', '/terms-of-service', '/terms', '/delete-account', '/account-deletion', '/data-deletion', '/maintenance'];

/** Small, dismissible storage notice. Choice is remembered in localStorage. */
const CookieConsent = () => {
  const { pathname } = useLocation();
  const [isVisible, setIsVisible] = useState(false);
  const toastRef = useRef(null);

  useEffect(() => {
    if (localStorage.getItem(COOKIE_CONSENT_KEY)) return undefined;
    const timer = setTimeout(() => setIsVisible(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  const handleConsent = (level) => {
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ level, date: new Date().toISOString() }));
    setIsVisible(false);
  };

  // Publish the notice height so public pages can pad their end and never be hidden behind it.
  useEffect(() => {
    if (!isVisible || !toastRef.current) return undefined;
    const root = document.documentElement;
    const node = toastRef.current;
    const publish = () => root.style.setProperty('--cookie-toast-h', `${Math.ceil(node.getBoundingClientRect().height) + 16}px`);
    publish();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(publish);
    observer?.observe(node);
    return () => {
      observer?.disconnect();
      root.style.removeProperty('--cookie-toast-h');
    };
  }, [isVisible]);

  if (!isVisible) return null;
  return (
    <aside ref={toastRef} className="ct-toast" data-side="left" data-public={PUBLIC_PATHS.includes(pathname)} role="region" aria-label="Cookie preferences">
      <div className="ct-toast-head">
        <span className="ct-toast-icon" aria-hidden="true"><Cookie size={18} strokeWidth={1.75} /></span>
        <div className="ct-toast-text">
          <strong>Cookies and storage</strong>
          <span>
            We use essential storage to keep you signed in and remember your display choices. See our{' '}
            <Link to="/privacy-policy">Privacy Policy</Link> and <Link to="/terms-of-service">Terms</Link>.
          </span>
        </div>
        <IconButton className="ct-toast-close" size="small" aria-label="Dismiss cookie notice" onClick={() => handleConsent('essential')}>
          <X size={16} strokeWidth={1.75} />
        </IconButton>
      </div>
      <div className="ct-toast-actions">
        <Button size="small" variant="outlined" onClick={() => handleConsent('essential')}>Essential only</Button>
        <Button size="small" variant="contained" onClick={() => handleConsent('all')}>Accept all</Button>
      </div>
    </aside>
  );
};

export default CookieConsent;
