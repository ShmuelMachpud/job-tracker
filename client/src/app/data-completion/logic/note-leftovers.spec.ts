import { job } from '../../people/testing/builders';
import { findNoteLeftovers } from './note-leftovers';

describe('findNoteLeftovers', () => {
  it('finds source and contact lines written by the migration', () => {
    const result = findNoteLeftovers([
      job({ id: 'j1', notes: 'ראיון טוב\nמקור: חבר מהצבא\n  איש קשר: יוסי 050-1234567  ' }),
    ]);

    expect(result.map(({ kind, line, value }) => ({ kind, line, value }))).toEqual([
      { kind: 'source', line: 'מקור: חבר מהצבא', value: 'חבר מהצבא' },
      { kind: 'contact', line: 'איש קשר: יוסי 050-1234567', value: 'יוסי 050-1234567' },
    ]);
  });

  it('ignores other lines, empty values and jobs without notes', () => {
    expect(findNoteLeftovers([job({ notes: 'המקור: לא\nמקור:' }), job({ notes: null })])).toEqual(
      [],
    );
  });
});
