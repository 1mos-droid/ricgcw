/**
 * Excel export with the church logo and name at the top of every sheet.
 * SheetJS cannot place pictures, so the logo is added to the finished .xlsx
 * package (a zip of XML parts) before it is downloaded.
 *
 * @module utils/brandedWorkbook
 */

import { CHURCH_LINE, CHURCH_NAME, dataUrlToBytes, downloadBlob, loadLogo } from './brandAssets';

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG_REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
const EMU_PER_PX = 9525;
const LOGO_PX = 88;

/** Rows above the data: four of letterhead, one blank. */
export const LETTERHEAD_ROWS = 5;

const encode = (text) => new TextEncoder().encode(text);
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

const drawingXml = (width, height) => `${XML}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>38100</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>38100</xdr:rowOff></xdr:from><xdr:ext cx="${width}" cy="${height}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Church logo" descr="${CHURCH_NAME} logo"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip xmlns:r="${REL}" r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${width}" cy="${height}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`;

const relsXml = (type, target) => `${XML}<Relationships xmlns="${PKG_REL}"><Relationship Id="rId1" Type="${REL}/${type}" Target="${target}"/></Relationships>`;

/**
 * Adds the logo to the top left of every sheet in an .xlsx package.
 * @param {object} CFB - The zip reader bundled with SheetJS.
 * @param {ArrayBuffer} buffer - The .xlsx file.
 * @param {number} sheetCount
 * @param {{ png: Uint8Array, ratio: number }} logo
 * @returns {Uint8Array}
 */
export const addLogoToSheets = (CFB, buffer, sheetCount, { png, ratio }) => {
  const zip = CFB.read(new Uint8Array(buffer), { type: 'array' });
  const edit = (path, change) => {
    const part = CFB.find(zip, path);
    part.content = encode(change(new TextDecoder().decode(new Uint8Array(part.content))));
    part.size = part.content.length;
  };
  const height = LOGO_PX * EMU_PER_PX;
  const width = Math.round(height * ratio);
  let overrides = '';
  CFB.utils.cfb_add(zip, '/xl/media/image1.png', png);
  for (let n = 1; n <= sheetCount; n += 1) {
    CFB.utils.cfb_add(zip, `/xl/drawings/drawing${n}.xml`, encode(drawingXml(width, height)));
    CFB.utils.cfb_add(zip, `/xl/drawings/_rels/drawing${n}.xml.rels`, encode(relsXml('image', '../media/image1.png')));
    CFB.utils.cfb_add(zip, `/xl/worksheets/_rels/sheet${n}.xml.rels`, encode(relsXml('drawing', `../drawings/drawing${n}.xml`)));
    edit(`/xl/worksheets/sheet${n}.xml`, (xml) => xml.replace('</worksheet>', `<drawing r:id="rId1"/></worksheet>`));
    overrides += `<Override PartName="/xl/drawings/drawing${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`;
  }
  edit('/[Content_Types].xml', (xml) => xml.replace('</Types>', `${overrides}</Types>`));
  return new Uint8Array(CFB.write(zip, { fileType: 'zip', type: 'array', compression: true }));
};

/** Column widths that fit the first rows, with column A wide enough for the logo. */
const columnWidths = (rows) => {
  const widths = [];
  rows.slice(0, 200).forEach((row) => row.forEach((cell, i) => {
    widths[i] = Math.min(Math.max(widths[i] || 10, String(cell ?? '').length + 2), 48);
  }));
  widths[0] = Math.max(widths[0] || 0, 17);
  return Array.from(widths, (wch) => ({ wch: wch || 10 }));
};

/**
 * Builds and downloads a workbook.
 * @param {{ title: string, sheets: Array<{ name: string, rows: Array<object>|Array<Array> }>, fileName: string }} options
 *   Each sheet's rows are records (keys become headings) or plain arrays.
 * @returns {Promise<void>}
 */
export const saveBrandedWorkbook = async ({ title, sheets, fileName }) => {
  const [mod, logo] = await Promise.all([import('xlsx'), loadLogo()]);
  const XLSX = mod.utils ? mod : mod.default;
  const workbook = XLSX.utils.book_new();
  sheets.forEach(({ name, rows }) => {
    const plain = Array.isArray(rows[0]);
    const sheet = XLSX.utils.aoa_to_sheet([
      [null, CHURCH_NAME],
      [null, CHURCH_LINE],
      [null, title],
      [null, `Generated ${new Date().toLocaleString()}`],
    ]);
    const origin = { r: LETTERHEAD_ROWS, c: 0 };
    if (plain) XLSX.utils.sheet_add_aoa(sheet, rows, { origin });
    else XLSX.utils.sheet_add_json(sheet, rows, { origin });
    sheet['!cols'] = columnWidths(plain ? rows : [Object.keys(rows[0] || {}), ...rows.map((row) => Object.values(row))]);
    sheet['!rows'] = Array.from({ length: LETTERHEAD_ROWS - 1 }, () => ({ hpt: 18 }));
    XLSX.utils.book_append_sheet(workbook, sheet, name);
  });
  const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
  const file = logo
    ? addLogoToSheets(XLSX.CFB, buffer, sheets.length, { png: dataUrlToBytes(logo.dataUrl), ratio: logo.ratio })
    : buffer;
  downloadBlob(new Blob([file], { type: XLSX_TYPE }), `${fileName}.xlsx`);
};
