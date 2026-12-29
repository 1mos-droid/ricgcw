/**
 * Saves an on-screen QR code as a printable poster with the church logo.
 *
 * @module utils/qrImage
 */

import { CHURCH_NAME, downloadBlob, loadLogo } from './brandAssets';

const WIDTH = 800;
const QR = 560;
const LOGO = 150;
const FONT = "Geist, 'Segoe UI', Roboto, sans-serif";

const loadSvg = (svg) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error('The QR code could not be drawn'));
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
});

/** Writes centred text, shrinking it until it fits. */
const centred = (ctx, text, y, { size, weight, color }) => {
  let px = size;
  do {
    ctx.font = `${weight} ${px}px ${FONT}`;
    px -= 1;
  } while (ctx.measureText(text).width > WIDTH - 80 && px > 14);
  ctx.fillStyle = color;
  ctx.fillText(text, WIDTH / 2, y);
};

/**
 * Downloads the QR code with the given element id as a PNG. The logo sits
 * above the code, never on it, so scanning is unaffected.
 * @param {string} svgId
 * @param {{ title: string, note?: string, fileName: string }} options
 * @returns {Promise<void>}
 */
export const saveQrImage = async (svgId, { title, note, fileName }) => {
  const svg = document.getElementById(svgId);
  if (!svg) return;
  try {
    const [logo, code] = await Promise.all([loadLogo(), loadSvg(svg), document.fonts?.ready]);
    const top = logo ? 40 + LOGO + 50 : 70;
    const qrTop = top + 80;
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = qrTop + QR + (note ? 90 : 50);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    if (logo) ctx.drawImage(logo.image, (WIDTH - LOGO * logo.ratio) / 2, 40, LOGO * logo.ratio, LOGO);
    centred(ctx, CHURCH_NAME, top, { size: 26, weight: 500, color: '#57605a' });
    centred(ctx, title, top + 48, { size: 40, weight: 650, color: '#101512' });
    ctx.drawImage(code, (WIDTH - QR) / 2, qrTop, QR, QR);
    if (note) centred(ctx, note, qrTop + QR + 52, { size: 26, weight: 500, color: '#57605a' });
    const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/png'); });
    if (!blob) throw new Error('The browser could not create the image');
    downloadBlob(blob, fileName);
  } catch (err) {
    console.error('QR image error:', err);
  }
};
