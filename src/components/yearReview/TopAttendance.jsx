import React from 'react';
import { UsersRound } from 'lucide-react';
import Section from '../page/Section';
import EmptyState from '../page/EmptyState';
import { formatNames, plural } from './yearReviewData';
import './yearReview.css';

const SHOWN = 5;

const Board = ({ title, ranked }) => {
  const hidden = ranked.length - SHOWN;
  // Say so when the cut falls inside a tie, so nobody seems to be ranked lower.
  const tiedOut = hidden > 0 ? ranked.slice(SHOWN).filter((p) => p.count === ranked[SHOWN - 1].count).length : 0;
  return (
    <div className="yr-board">
      <h3>{title}</h3>
      {ranked.length === 0 ? <p className="yr-board-note">No check-ins recorded.</p> : (
        <ol>
          {ranked.slice(0, SHOWN).map((person) => (
            <li key={person.id} data-first={person.rank === 1 || undefined}>
              <span className="yr-rank">{person.rank}</span>
              <span className="yr-name">{person.name}</span>
              <span className="yr-count">{person.count}</span>
            </li>
          ))}
        </ol>
      )}
      {tiedOut > 0 && <p className="yr-board-note">{tiedOut} more with {ranked[SHOWN - 1].count}</p>}
    </div>
  );
};

/** Who came most often: everyone together first, then the top five per branch. */
export default function TopAttendance({ people }) {
  const { winners } = people.overall;
  return (
    <Section title="Came most often" description="Service days attended. Two services on one day count once.">
      {winners.length === 0 ? (
        <EmptyState compact icon={UsersRound} title="No check-ins recorded" description="Members checked in on the Attendance page are ranked here." />
      ) : (
        <>
          <div className="yr-winner">
            <span>{people.byBranch.length > 1 ? 'All branches together' : people.byBranch[0].name}</span>
            <strong>{formatNames(winners)}</strong>
            <span>{winners[0].count} of {plural(people.serviceDays, 'service day')}{winners.length > 1 ? ' each' : winners[0].branch && people.byBranch.length > 1 ? `, ${winners[0].branch}` : ''}</span>
          </div>
          <div className="yr-boards">
            {people.byBranch.map((b) => <Board key={b.name} title={b.name} ranked={b.ranked} />)}
            {people.noBranch.ranked.length > 0 && <Board title="No branch on profile" ranked={people.noBranch.ranked} />}
          </div>
        </>
      )}
    </Section>
  );
}
