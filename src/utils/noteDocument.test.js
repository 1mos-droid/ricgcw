import { describe, expect, it } from 'vitest';
import { buildNoteXml } from './noteDocument';

const note = { title: 'Faith & works', preacher: 'Pastor <Ama>', date: '2026-12-27', notesText: 'Ɔdɔ ne\nsecond\u0007 line', tags: ['Faith'], scriptureReferences: ['James 2:17'] };

describe('buildNoteXml', () => {
  it('produces valid XML with the logo, church name and every line of the note', () => {
    const xml = buildNoteXml(note, { ratio: 1.1 });
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    expect(doc.getElementsByTagName('parsererror')).toHaveLength(0);
    expect(doc.documentElement.textContent).toContain('Rhema Inner Court Gospel Church');
    expect(doc.documentElement.textContent).toContain('Pastor <Ama>');
    expect(doc.documentElement.textContent).toContain('Ɔdɔ ne');
    expect(doc.documentElement.textContent).toContain('second line');
    expect(xml).toContain('r:embed="rId1"');
  });

  it('leaves the picture out when the logo could not load', () => {
    expect(buildNoteXml(note, null)).not.toContain('r:embed');
  });
});
