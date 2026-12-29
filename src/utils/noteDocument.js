/**
 * Saves a sermon note as a Word document with the church logo. A .docx keeps
 * every character (including Twi letters) and stays editable.
 *
 * @module utils/noteDocument
 */

import { CHURCH_LINE, CHURCH_NAME, dataUrlToBytes, downloadBlob, loadLogo } from './brandAssets';

const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG_REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const LOGO_EMU = 900000;

const encode = (text) => new TextEncoder().encode(text);

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
// Control characters are not allowed in XML and would make Word refuse the file.
// eslint-disable-next-line no-control-regex
const escapeXml = (text) => String(text ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>]/g, (c) => ESCAPES[c]);

const paragraph = (text, { size = 22, bold = false, color = '101512', after = 80 } = {}) => (
  `<w:p><w:pPr><w:spacing w:after="${after}"/></w:pPr><w:r><w:rPr>${bold ? '<w:b/>' : ''}<w:color w:val="${color}"/><w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`
);

const logoParagraph = (ratio) => {
  const cx = Math.round(LOGO_EMU * ratio);
  return `<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${LOGO_EMU}"/><wp:docPr id="1" name="Church logo" descr="${CHURCH_NAME} logo"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="logo.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${LOGO_EMU}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
};

/**
 * The Word document body for a note.
 * @param {import('./sermonNotes').SermonNote} note
 * @param {{ ratio: number }|null} logo
 * @returns {string} XML for word/document.xml
 */
export const buildNoteXml = (note, logo) => {
  const muted = { color: '57605A' };
  const details = [
    note.preacher && `Preacher: ${note.preacher}`,
    `Date: ${note.date}`,
    note.scriptureReferences.length > 0 && `Scriptures: ${note.scriptureReferences.join(', ')}`,
    note.tags.length > 0 && `Tags: ${note.tags.join(', ')}`,
  ].filter(Boolean);
  const body = [
    logo ? logoParagraph(logo.ratio) : '',
    paragraph(CHURCH_NAME, { size: 28, bold: true, after: 0 }),
    paragraph(CHURCH_LINE, { ...muted, size: 20, after: 360 }),
    paragraph(note.title, { size: 36, bold: true, color: '0F6B43' }),
    ...details.map((line) => paragraph(line, { ...muted, size: 20, after: 20 })),
    paragraph('', { after: 120 }),
    ...String(note.notesText || '').split(/\r?\n/).map((line) => paragraph(line)),
  ].join('');
  return `${XML}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${REL}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
};

/**
 * Downloads the note as a .docx file.
 * @param {import('./sermonNotes').SermonNote} note
 * @returns {Promise<void>}
 */
export const saveNoteDocument = async (note) => {
  const [mod, logo] = await Promise.all([import('xlsx'), loadLogo()]);
  // SheetJS bundles the zip writer; nothing here is a spreadsheet.
  const CFB = mod.CFB || mod.default.CFB;
  const zip = CFB.utils.cfb_new();
  const add = (path, content) => CFB.utils.cfb_add(zip, path, content);
  add('/[Content_Types].xml', encode(`${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`));
  add('/_rels/.rels', encode(`${XML}<Relationships xmlns="${PKG_REL}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>`));
  add('/word/document.xml', encode(buildNoteXml(note, logo)));
  if (logo) {
    add('/word/_rels/document.xml.rels', encode(`${XML}<Relationships xmlns="${PKG_REL}"><Relationship Id="rId1" Type="${REL}/image" Target="media/logo.png"/></Relationships>`));
    add('/word/media/logo.png', dataUrlToBytes(logo.dataUrl));
  }
  const file = new Uint8Array(CFB.write(zip, { fileType: 'zip', type: 'array', compression: true }));
  downloadBlob(new Blob([file], { type: DOCX_TYPE }), `${note.title.replace(/[\\/:*?"<>|\s]+/g, '_')}_study_journal.docx`);
};
