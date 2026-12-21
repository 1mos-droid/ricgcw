import React from 'react';
import { useNavigate } from 'react-router-dom';
import './dashboard.css';

/**
 * Row of shortcut buttons. Each action is `{ label, icon, to?, onClick?, primary? }`;
 * on phones they become a two-column grid of 48px targets.
 */
export default function QuickActions({ actions, label = 'Quick actions' }) {
  const navigate = useNavigate();
  return (
    <nav className="db-actions" aria-label={label}>
      {actions.map(({ label: text, icon: Icon, to, onClick, primary }) => (
        <button
          key={text}
          type="button"
          className="db-action"
          data-primary={primary ? 'true' : undefined}
          onClick={onClick || (() => navigate(to))}
        >
          {Icon && <Icon size={18} strokeWidth={1.75} aria-hidden="true" />}
          {text}
        </button>
      ))}
    </nav>
  );
}
