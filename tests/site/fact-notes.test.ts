import { readdirSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { expect, test } from 'vitest';
import { concerns, engines, layers } from '../../site/src/lib/browse.ts';
import { factNotes } from '../../site/src/lib/fact-notes.ts';

const helperNames = ['phpstan', 'eslint'].flatMap((engine) =>
  readdirSync(join(import.meta.dirname, '../../helpers', engine)).map((file) => basename(file, extname(file))),
);

test.each([
  ['layer', layers, factNotes.layer],
  ['concern', concerns, factNotes.concern],
  ['engine', engines, factNotes.engine],
  ['status', ['active', 'deprecated'], factNotes.status],
  ['helper', helperNames, factNotes.helper],
] as const)('each %s value has a note', (_group, values, notes) => {
  for (const value of values) {
    expect(notes[value], value).toMatch(/^\S.{10,200}\.$/);
  }
});

test('the notes use no em dash', () => {
  const all = Object.values(factNotes).flatMap((group) => Object.values(group));

  expect(all.filter((note) => note.includes('—'))).toEqual([]);
});
