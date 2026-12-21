import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import './public.css';

/**
 * Celebratory confirmation card for the public pages.
 *
 * @param {object} props
 * @param {string} props.title - Rendered as the page h1.
 * @param {React.ReactNode} [props.children] - Supporting text or extra content.
 * @param {React.ReactNode} [props.actions] - Buttons, stacked full width.
 * @param {'success'|'gold'} [props.tone='success']
 * @param {React.ComponentType} [props.icon] - lucide icon.
 */
const SuccessState = ({ title, children, actions, tone = 'success', icon = CheckCircle2 }) => {
  const Icon = icon;
  return (
  <section className="pub-card pub-success" data-tone={tone} aria-live="polite">
    <div className="pub-success-icon"><Icon size={34} strokeWidth={1.75} aria-hidden /></div>
    <h1>{title}</h1>
    {children}
    {actions && <div className="pub-actions">{actions}</div>}
  </section>
  );
};

export default SuccessState;
