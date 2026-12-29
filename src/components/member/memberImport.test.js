import { describe, expect, it } from 'vitest';
import { findHeadingRow } from './memberImport';

describe('findHeadingRow', () => {
  it('skips the church letterhead on our own exports', () => {
    expect(findHeadingRow([[null, 'Rhema Inner Court Gospel Church'], [null, 'Word Assembly Worldwide'], [null, 'Member directory'], [], [], ['ID', 'Name', 'Email'], ['RM1', 'Ama']])).toBe(5);
  });

  it('uses the first row for an ordinary sheet, or when there is no name column', () => {
    expect(findHeadingRow([['Full Name', 'Phone'], ['Ama', '024']])).toBe(0);
    expect(findHeadingRow([['Phone'], ['024']])).toBe(0);
  });
});
