import React, { useId, useState } from 'react';
import { Button } from '@mui/material';
import { Check, Copy, Download } from 'lucide-react';
import QRCode from 'react-qr-code';
import './visitors.css';

const ICON = { size: 18, strokeWidth: 1.75 };

// Absolute link to the public connect-card page.
const getWelcomeUrl = () => `${window.location.origin}/welcome`;

/**
 * Printable QR code that opens the public /welcome connect card, so visitors
 * who want follow-up can leave details on their own phone.
 *
 * @param {object} props
 * @param {number} [props.size=200] - QR size in px.
 * @param {string} [props.title] - Heading above the code; pass '' to leave it out.
 * @param {string} [props.description] - One line under the heading.
 * @param {boolean} [props.showActions=true] - Show copy-link and download buttons.
 * @param {'card'|'plain'} [props.variant='card'] - `plain` drops the border, e.g. inside a dialog.
 */
const WelcomeQrCard = ({
  size = 200,
  title = 'Visitor connect card',
  description = 'Visitors scan this to leave a card on their own phone. Nothing is added to the member list.',
  showActions = true,
  variant = 'card',
}) => {
  const svgId = `welcome-qr-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;
  const url = getWelcomeUrl();
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Welcome QR copy failed:', err?.message);
    }
  };

  const download = () => {
    const svg = document.getElementById(svgId);
    if (!svg) return;
    const data = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const pad = 32;
    canvas.width = size + pad * 2;
    canvas.height = size + pad * 2;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, pad, pad, size, size);
      const link = document.createElement('a');
      link.download = 'Visitor_Welcome_QR.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(data)))}`;
  };

  return (
    <div className="wq" data-variant={variant}>
      {title && <h3 className="wq-title">{title}</h3>}
      {description && <p className="wq-description">{description}</p>}
      <div className="wq-code">
        <QRCode id={svgId} value={url} size={size} level="M" />
      </div>
      <p className="wq-url">{url.replace(/^https?:\/\//, '')}</p>
      {showActions && (
        <div className="wq-actions">
          <Button variant="outlined" onClick={copyLink} startIcon={copied ? <Check {...ICON} /> : <Copy {...ICON} />}>
            {copied ? 'Copied' : 'Copy link'}
          </Button>
          <Button variant="outlined" onClick={download} startIcon={<Download {...ICON} />}>
            Download PNG
          </Button>
        </div>
      )}
    </div>
  );
};

export default WelcomeQrCard;
