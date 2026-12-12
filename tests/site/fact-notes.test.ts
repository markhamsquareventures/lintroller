import { expect, test } from 'vitest';
import { factNotes } from '../../site/src/lib/fact-notes.ts';

test('each fact name with a popover has one definition', () => {
  expect(Object.keys(factNotes).sort()).toEqual(['Concern', 'Engine', 'Helpers', 'Layer', 'Status']);

  for (const note of Object.values(factNotes)) {
    expect(note).toMatch(/^\S.{20,300}\.$/);
  }
});

test('the definitions use no em dash', () => {
  expect(Object.values(factNotes).filter((note) => note.includes('—'))).toEqual([]);
});
