import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'react-qr-code';
import PrintHeader from '../../page/PrintHeader';

/**
 * Prints a member's ID card on its own, then calls `onDone`. Mount it to print.
 */
export default function MemberIdCardPrint({ member, qrValue, onDone }) {
  const sheetRef = useRef(null);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; }, [onDone]);

  useEffect(() => {
    let cancelled = false;
    const finish = () => doneRef.current();
    window.addEventListener('afterprint', finish);
    const logo = sheetRef.current?.querySelector('img');
    // Wait for the logo, or the card can print without it.
    Promise.resolve(logo?.decode?.()).catch(() => {}).then(() => { if (!cancelled) window.print(); });
    return () => { cancelled = true; window.removeEventListener('afterprint', finish); };
  }, []);

  return createPortal(
    <div className="print-sheet" ref={sheetRef}>
      <div className="id-card">
        <PrintHeader />
        <div className="id-card-body">
          <QRCode value={qrValue} size={120} level="H" />
          <div>
            <h1>{member.name}</h1>
            {member.memberId && <p>{member.memberId}</p>}
            {member.branch && <p>{member.branch}</p>}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
