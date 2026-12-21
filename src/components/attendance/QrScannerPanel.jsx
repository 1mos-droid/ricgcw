import React, { useEffect, useRef } from 'react';
import './attendance.css';

/**
 * Camera scanner for member QR codes. html5-qrcode is loaded only when the
 * panel opens, so the attendance page stays light.
 *
 * @param {object} props
 * @param {(decodedText: string) => void} props.onDecode - Called for every successful read.
 */
const QrScannerPanel = ({ onDecode }) => {
  const handlerRef = useRef(onDecode);
  useEffect(() => {
    handlerRef.current = onDecode;
  });

  useEffect(() => {
    let scanner = null;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { Html5QrcodeScanner } = await import('html5-qrcode');
        if (cancelled) return;
        scanner = new Html5QrcodeScanner('reader', {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
          showTorchButtonIfSupported: true,
        }, false);
        scanner.render((decodedText) => handlerRef.current(decodedText), () => {
          // Scanning...
        });
      } catch (e) {
        console.error('Scanner Initialization Error', e);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (scanner) scanner.clear().catch((err) => console.error('Scanner cleanup failed', err));
    };
  }, []);

  return (
    <div className="att-scanner">
      <div id="reader" className="att-scanner-frame" />
      <p className="att-scanner-hint">Hold a member's QR code inside the frame. Each scan marks them present.</p>
    </div>
  );
};

export default QrScannerPanel;
