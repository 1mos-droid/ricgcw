import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getRecapSeason } from '../../utils/yearUtils';
import './yearReview.css';

/** Dashboard invitation to the recap, shown from 15 December to 31 January. */
export default function RecapBanner() {
  const season = getRecapSeason();
  if (!season) return null;
  return (
    <Link className="yr-banner" to={`/year-in-review?year=${season.year}&play=1`}>
      <span className="yr-banner-year" aria-hidden="true">{season.year}</span>
      <span className="yr-banner-text">
        <strong>{season.complete ? `${season.year} in review is ready` : `See ${season.year} so far`}</strong>
        <span>Total income, highest attendance and who came most often.</span>
      </span>
      <ArrowRight size={20} strokeWidth={1.75} aria-hidden="true" />
    </Link>
  );
}
