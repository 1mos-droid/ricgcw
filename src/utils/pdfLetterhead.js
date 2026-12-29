/**
 * Church letterhead and page footer for jsPDF documents (A4, millimetres).
 *
 * @module utils/pdfLetterhead
 */

import { CHURCH_LINE, CHURCH_NAME, loadLogo } from './brandAssets';

export const PDF_BRAND = [15, 107, 67];
export const PDF_INK = [16, 21, 18];
export const PDF_MUTED = [87, 96, 90];

/** Table margins that keep rows clear of the footer. */
export const PDF_MARGIN = { top: 16, right: 14, bottom: 24, left: 14 };

const LOGO_MM = 24;
const FOOTER_LOGO_MM = 8;

const drawLogo = (doc, logo, x, y, height) => {
  if (logo) doc.addImage(logo.dataUrl, 'PNG', x, y, height * logo.ratio, height, 'church-logo', 'FAST');
};

/**
 * Draws the logo, church name, title and detail lines on the current page.
 * @param {object} doc - jsPDF document.
 * @param {{ title: string, lines?: string[] }} content
 * @returns {Promise<number>} Where the body can start, in mm from the top.
 */
export const addPdfLetterhead = async (doc, { title, lines = [] }) => {
  const logo = await loadLogo();
  const width = doc.internal.pageSize.getWidth();
  drawLogo(doc, logo, 14, 11, LOGO_MM);
  const x = logo ? 14 + LOGO_MM * logo.ratio + 5 : 14;
  doc.setFont(undefined, 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...PDF_INK);
  doc.text(CHURCH_NAME, x, 22);
  doc.setFont(undefined, 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...PDF_MUTED);
  doc.text(CHURCH_LINE, x, 28);
  doc.setDrawColor(...PDF_BRAND);
  doc.setLineWidth(0.6);
  doc.line(14, 39, width - 14, 39);

  doc.setFont(undefined, 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...PDF_BRAND);
  doc.text(title, 14, 50);
  doc.setFont(undefined, 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...PDF_MUTED);
  lines.forEach((line, i) => doc.text(line, 14, 57 + i * 5));
  return 57 + lines.length * 5 + 3;
};

/**
 * Adds the logo, church name and page number to the foot of every page. Call
 * once, just before saving.
 * @param {object} doc - jsPDF document.
 * @returns {Promise<void>}
 */
export const addPdfFooters = async (doc) => {
  const logo = await loadLogo();
  const pages = doc.getNumberOfPages();
  const width = doc.internal.pageSize.getWidth();
  const y = doc.internal.pageSize.getHeight() - 16;
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    drawLogo(doc, logo, 14, y, FOOTER_LOGO_MM);
    doc.setFont(undefined, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...PDF_MUTED);
    doc.text(CHURCH_NAME, logo ? 14 + FOOTER_LOGO_MM * logo.ratio + 3 : 14, y + 5);
    doc.text(`Page ${page} of ${pages}`, width - 14, y + 5, { align: 'right' });
  }
};
