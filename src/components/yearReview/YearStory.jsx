import React, { useMemo, useState } from 'react';
import { Dialog } from '@mui/material';
import { ChevronLeft, ChevronRight, ImageDown, RotateCcw, X } from 'lucide-react';
import StoryCard from './StoryCard';
import { getStoryCards } from './yearReviewData';
import { LOGO_URL } from '../../utils/brandAssets';
import './yearReview.css';

/**
 * Full-screen recap: one figure per card. Tap the right side (or press the
 * right arrow) to go on, the left side to go back. Nothing advances by
 * itself, so each figure can be read aloud at a leaders' meeting.
 */
export default function YearStory({ review, onClose, onSaveImage }) {
  const cards = useMemo(() => getStoryCards(review), [review]);
  const [index, setIndex] = useState(0);
  const card = cards[index];
  const last = index === cards.length - 1;
  const go = (step) => setIndex((i) => Math.min(Math.max(i + step, 0), cards.length - 1));

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowRight') go(1);
    if (event.key === 'ArrowLeft') go(-1);
  };

  return (
    <Dialog open fullScreen onClose={onClose} onKeyDown={handleKeyDown} slotProps={{ paper: { 'aria-label': `${review.year} in review` } }}>
      <div className="yr-story" data-tone={card.tone}>
        <div className="yr-progress" aria-hidden="true">
          {cards.map((c, i) => <i key={c.id} data-done={i <= index || undefined} />)}
        </div>
        <img className="yr-logo" src={LOGO_URL} alt="RICGCW" data-large={index === 0 || undefined} />
        <button type="button" className="yr-icon yr-close" onClick={onClose} aria-label="Close recap"><X size={22} strokeWidth={2} /></button>

        <button type="button" className="yr-zone" data-side="back" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous card">
          <ChevronLeft size={28} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button type="button" className="yr-zone" data-side="next" onClick={() => go(1)} disabled={last} aria-label="Next card" autoFocus>
          <ChevronRight size={28} strokeWidth={1.75} aria-hidden="true" />
        </button>

        <div className="yr-stage" aria-live="polite">
          <div key={card.id} className="yr-card" data-card={card.id} role="group" aria-label={`Card ${index + 1} of ${cards.length}`}>
            <StoryCard id={card.id} review={review} />
            {index === 0 && <p className="yr-hint">Tap to continue</p>}
            {last && (
              <div className="yr-end">
                <button type="button" className="yr-button" data-primary onClick={onSaveImage}><ImageDown size={18} strokeWidth={1.75} aria-hidden="true" />Save as image</button>
                <button type="button" className="yr-button" onClick={() => setIndex(0)}><RotateCcw size={18} strokeWidth={1.75} aria-hidden="true" />Play again</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
