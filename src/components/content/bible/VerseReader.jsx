import React from 'react';
import { Button, Skeleton } from '@mui/material';
import { ChevronLeft, ChevronRight, SearchX } from 'lucide-react';
import EmptyState from '../../page/EmptyState';
import './bible.css';

const highlight = (text, query) => {
  if (!query) return text;
  const lower = text.toLowerCase();
  const parts = [];
  let start = 0;
  let index = lower.indexOf(query);
  while (index !== -1) {
    if (index > start) parts.push(text.slice(start, index));
    parts.push(<mark key={index}>{text.slice(index, index + query.length)}</mark>);
    start = index + query.length;
    index = lower.indexOf(query, start);
  }
  parts.push(text.slice(start));
  return parts;
};

/**
 * Focused chapter view: continuous prose with Court green verse numbers. Tapping a
 * verse selects it for the notes action bar.
 */
export default function VerseReader({
  bookName,
  chapterNumber,
  versionLabel,
  verses,
  loading,
  searchQuery,
  selected,
  onToggleVerse,
  fontSize,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
}) {
  const onKey = (number) => (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onToggleVerse(number);
    }
  };

  return (
    <article className="bv-page" style={{ '--bv-size': `${fontSize}px` }} aria-busy={loading}>
      <div className="bv-text">
        <header className="bv-head">
          {bookName
            ? <h2>{`${bookName} ${chapterNumber}`}</h2>
            : loading ? <Skeleton variant="text" width={180} height={44} aria-label="Loading passage" /> : <h2>Bible unavailable</h2>}
          <span>{versionLabel}</span>
        </header>

        {loading ? (
          <div className="bv-skel">
            {[96, 88, 100, 72, 92, 84].map((w, i) => <Skeleton key={i} variant="text" width={`${w}%`} height={28} />)}
          </div>
        ) : searchQuery ? (
          verses.length === 0 ? (
            <EmptyState compact icon={SearchX} title="No verses match" description={`Nothing in this chapter contains “${searchQuery}”.`} />
          ) : (
            <div className="bv-results">
              {verses.map((verse) => (
                <button
                  key={verse.number}
                  type="button"
                  className="bv-result"
                  aria-pressed={selected.has(verse.number)}
                  onClick={() => onToggleVerse(verse.number)}
                >
                  <span className="bv-num">{verse.number}</span>
                  <span>{highlight(verse.text, searchQuery)}</span>
                </button>
              ))}
            </div>
          )
        ) : verses.length === 0 ? (
          <EmptyState compact title="This chapter is unavailable" description="Check your connection or try another translation." />
        ) : (
          <p className="bv-prose">
            {verses.map((verse) => (
              <React.Fragment key={verse.number}>
                <span
                  role="button"
                  tabIndex={0}
                  className="bv-verse"
                  aria-pressed={selected.has(verse.number)}
                  onClick={() => onToggleVerse(verse.number)}
                  onKeyDown={onKey(verse.number)}
                >
                  <sup className="bv-num" aria-hidden="true">{verse.number}</sup>
                  <span className="visually-hidden">Verse {verse.number}. </span>
                  {verse.text}
                </span>{' '}
              </React.Fragment>
            ))}
          </p>
        )}
      </div>

      {!loading && !searchQuery && verses.length > 0 && (
        <nav className="bv-chapnav" aria-label="Chapter navigation">
          <Button variant="outlined" startIcon={<ChevronLeft size={18} strokeWidth={1.75} />} disabled={!hasPrev} onClick={onPrev}>Previous</Button>
          <Button variant="outlined" endIcon={<ChevronRight size={18} strokeWidth={1.75} />} disabled={!hasNext} onClick={onNext}>Next chapter</Button>
        </nav>
      )}
    </article>
  );
}
