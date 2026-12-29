import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { addLogoToSheets } from './brandedWorkbook';

const build = (names) => {
  const workbook = XLSX.utils.book_new();
  names.forEach((name) => XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Name'], [name]]), name));
  return XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
};

const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3]);

describe('addLogoToSheets', () => {
  it('places the logo on every sheet and keeps the data readable', () => {
    const file = addLogoToSheets(XLSX.CFB, build(['Members', 'Events']), 2, { png, ratio: 1.1 });
    const zip = XLSX.CFB.read(file, { type: 'array' });
    const text = (path) => new TextDecoder().decode(new Uint8Array(XLSX.CFB.find(zip, path).content));

    expect(Array.from(XLSX.CFB.find(zip, '/xl/media/image1.png').content)).toEqual(Array.from(png));
    [1, 2].forEach((n) => {
      expect(text(`/xl/worksheets/sheet${n}.xml`)).toContain('<drawing r:id="rId1"/></worksheet>');
      expect(text(`/xl/worksheets/_rels/sheet${n}.xml.rels`)).toContain(`drawing${n}.xml`);
      expect(text('/[Content_Types].xml')).toContain(`/xl/drawings/drawing${n}.xml`);
    });

    const workbook = XLSX.read(file, { type: 'array' });
    expect(XLSX.utils.sheet_to_json(workbook.Sheets.Events)).toEqual([{ Name: 'Events' }]);
  });
});
