import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { isPageFile, readProjectLayout } from '../../helpers/eslint/project-layout.ts';

function projectWith(json?: string): string {
  const root = mkdtempSync(join(tmpdir(), 'lintroller-'));

  if (json !== undefined) {
    writeFileSync(join(root, 'lint-rules.json'), json);
  }

  return root;
}

test('it uses the Laravel defaults when lint-rules.json is missing', () => {
  const root = projectWith();

  expect(readProjectLayout(root).pages).toBe('resources/js/pages');
  expect(isPageFile(join(root, 'resources/js/pages/Users/Show.tsx'), root)).toBe(true);
});

test('it reads the pages path from lint-rules.json', () => {
  const root = projectWith('{"pages": "resources/js/Pages"}');

  expect(isPageFile(join(root, 'resources/js/Pages/Home.tsx'), root)).toBe(true);
  expect(isPageFile(join(root, 'resources/js/pages/Home.tsx'), root)).toBe(false);
});

test('it keeps the default for a key that lint-rules.json leaves out', () => {
  expect(readProjectLayout(projectWith('{"models": "src/Models"}')).pages).toBe('resources/js/pages');
});

test('it fails on a lint-rules.json that is not valid JSON', () => {
  const root = projectWith('{"pages": ');

  expect(() => readProjectLayout(root)).toThrow('lint-rules.json');
});

test('a file outside the pages folder is not a page file', () => {
  const root = projectWith();

  expect(isPageFile(join(root, 'resources/js/lib/http.ts'), root)).toBe(false);
  expect(isPageFile(join(root, 'resources/js/pages-old/Home.tsx'), root)).toBe(false);
});

test('a pages path with slashes at the ends still matches', () => {
  const root = projectWith('{"pages": "/resources/js/pages/"}');

  expect(isPageFile(join(root, 'resources/js/pages/Home.tsx'), root)).toBe(true);
});
