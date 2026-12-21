import React, { useEffect, useState } from 'react';
import PublicBar from './PublicBar';
import './content.css';

/**
 * Long-form reading layout with a sticky table of contents that tracks the
 * section in view. Each section: `{ id, title, body }`.
 */
export default function LegalLayout({ title, intro, meta, sections, footer }) {
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive(visible[0].target.id);
    }, { rootMargin: '-80px 0px -65% 0px' });
    sections.forEach(({ id }) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, [sections]);

  const jump = (id) => (event) => {
    event.preventDefault();
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.history.replaceState(null, '', `#${id}`);
  };

  return (
    <div className="ct-legal-page">
      <PublicBar />
      <div className="ct-legal">
        <nav className="ct-toc" aria-label="On this page">
          <p className="ct-toc-label">On this page</p>
          {sections.map((section, index) => (
            <a key={section.id} href={`#${section.id}`} onClick={jump(section.id)} aria-current={active === section.id}>
              {index + 1}. {section.title}
            </a>
          ))}
        </nav>
        <main className="ct-doc">
          <header className="ct-doc-head">
            <h1>{title}</h1>
            {intro && <p>{intro}</p>}
            {meta && <span className="ct-doc-meta">{meta}</span>}
          </header>
          {sections.map((section, index) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`}><span className="mono">{String(index + 1).padStart(2, '0')}</span>{section.title}</h2>
              {section.body}
            </section>
          ))}
          <footer className="ct-doc-foot">{footer}</footer>
        </main>
      </div>
    </div>
  );
}
