/**
 * Draws the recap as a portrait image (1080 x 1350) leaders can save.
 *
 * @module components/yearReview/recapImage
 */

import { downloadBlob, loadLogo } from '../../utils/brandAssets';
import { formatGHS } from '../finance/financeUtils';
import { formatNames, formatServiceDay, plural } from './yearReviewData';

const WIDTH = 1080;
const HEIGHT = 1350;
const PAD = 88;
const FONT = "Geist, 'Segoe UI', Roboto, sans-serif";

/** Largest size, from `size` down, at which `text` fits the image width. */
const fitText = (ctx, text, size) => {
  let px = size;
  do {
    ctx.font = `650 ${px}px ${FONT}`;
    px -= 2;
  } while (ctx.measureText(text).width > WIDTH - PAD * 2 && px > 22);
};

/**
 * The lines shown under the year.
 * @param {object} review - From buildYearReview().
 * @returns {Array<{ label: string, value: string, note?: string }>}
 */
export const getImageRows = ({ money, services, people }) => {
  const { winners } = people.overall;
  return [
    { label: 'Total income', value: formatGHS(money.income) },
    services.best && { label: 'Highest attendance', value: services.best.total.toLocaleString(), note: formatServiceDay(services.best.day) },
    winners.length > 0 && { label: 'Came most often', value: formatNames(winners), note: `${winners[0].count} of ${plural(people.serviceDays, 'service day')}` },
  ].filter(Boolean);
};

/**
 * Renders the image and downloads it.
 * @param {object} review - From buildYearReview().
 * @returns {Promise<void>}
 */
export const saveRecapImage = async (review) => {
  const [logo] = await Promise.all([loadLogo(), document.fonts?.ready]);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  const place = review.branches.length === 1 ? `RICGCW Word Assembly, ${review.branches[0]}` : 'RICGCW Word Assembly';

  ctx.fillStyle = '#101512';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  if (logo) {
    const size = 124;
    ctx.drawImage(logo.image, WIDTH - PAD - size * logo.ratio, 48, size * logo.ratio, size);
  }
  ctx.fillStyle = '#f2b33d';
  ctx.font = `500 34px ${FONT}`;
  ctx.fillText(place, PAD, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 330px ${FONT}`;
  ctx.fillText(String(review.year), PAD - 14, 430);
  ctx.fillStyle = '#b3bcb6';
  ctx.font = `400 34px ${FONT}`;
  ctx.fillText(review.complete ? 'The year in review' : 'The year so far', PAD, 500);

  getImageRows(review).forEach((row, i) => {
    const y = 610 + i * 235;
    ctx.fillStyle = '#353d37';
    ctx.fillRect(PAD, y - 40, WIDTH - PAD * 2, 2);
    ctx.fillStyle = '#b3bcb6';
    ctx.font = `400 32px ${FONT}`;
    ctx.fillText(row.label, PAD, y + 20);
    ctx.fillStyle = '#ffffff';
    fitText(ctx, row.value, 84);
    ctx.fillText(row.value, PAD, y + 108);
    if (row.note) {
      ctx.fillStyle = '#b3bcb6';
      ctx.font = `400 30px ${FONT}`;
      ctx.fillText(row.note, PAD, y + 158);
    }
  });

  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/png'); });
  if (!blob) throw new Error('The browser could not create the image');
  downloadBlob(blob, `RICGCW_${review.year}_in_review.png`);
};
