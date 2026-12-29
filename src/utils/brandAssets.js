/**
 * The church's name and logo for anything that leaves the app: PDFs,
 * spreadsheets, Word files, QR posters and saved images.
 *
 * @module utils/brandAssets
 */

export const CHURCH_NAME = 'Rhema Inner Court Gospel Church';
export const CHURCH_LINE = 'Word Assembly Worldwide';
export const LOGO_URL = '/ricgcw.png';

const LOGO_HEIGHT = 320;

let logoPromise = null;

const readLogo = () => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.height = LOGO_HEIGHT;
    canvas.width = Math.round((image.naturalWidth / image.naturalHeight) * LOGO_HEIGHT);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    resolve({ dataUrl, image, ratio: canvas.width / canvas.height });
  };
  image.onerror = () => reject(new Error('The logo image did not load'));
  image.src = LOGO_URL;
});

/**
 * The logo, scaled down so it does not bloat documents. Resolves to null if it
 * cannot load: a report without its logo is better than no report.
 * @returns {Promise<{ dataUrl: string, image: HTMLImageElement, ratio: number }|null>}
 */
export const loadLogo = async () => {
  logoPromise ??= readLogo();
  try {
    return await logoPromise;
  } catch (err) {
    logoPromise = null;
    console.warn('Church logo:', err?.message);
    return null;
  }
};

/**
 * Raw bytes of a base64 data URL.
 * @param {string} dataUrl
 * @returns {Uint8Array}
 */
export const dataUrlToBytes = (dataUrl) => Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));

/**
 * Downloads a blob as a file.
 * @param {Blob} blob
 * @param {string} fileName
 */
export const downloadBlob = (blob, fileName) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
