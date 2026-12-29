import React from 'react';
import { CHURCH_LINE, CHURCH_NAME, LOGO_URL } from '../../utils/brandAssets';
import './print.css';

/** Church logo and name for the top of anything printed from the browser. */
export default function PrintHeader() {
  return (
    <div className="print-header">
      <img src={LOGO_URL} alt="" />
      <div>
        <strong>{CHURCH_NAME}</strong>
        <span>{CHURCH_LINE}</span>
      </div>
    </div>
  );
}
