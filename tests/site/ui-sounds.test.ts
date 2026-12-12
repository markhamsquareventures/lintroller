import { expect, test } from 'vitest';
import { readSoundPreference, setSounds } from '../../site/src/lib/ui-sounds.ts';

function fakeStorage() {
  const items = new Map<string, string>();

  return { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value) };
}

test('sound is on when the visitor has not chosen', () => {
  expect(readSoundPreference(fakeStorage())).toBe(true);
});

test('the mute choice is kept in localStorage, not a cookie', () => {
  const storage = fakeStorage();

  setSounds(false, storage);
  expect(readSoundPreference(storage)).toBe(false);

  setSounds(true, storage);
  expect(readSoundPreference(storage)).toBe(true);
});
