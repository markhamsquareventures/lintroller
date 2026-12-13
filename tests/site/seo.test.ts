import { expect, test } from 'vitest';
import { homeTitle, inSitemap, ogImagePath } from '../../site/src/lib/seo.ts';

test('the home title names the stacks that people search for', () => {
  expect(homeTitle).toBe('Lint Roller · Lint rules for Laravel, Inertia and React');
});

test.each([
  [undefined, '/og/default.png'],
  [{ kind: 'rules', id: 'inertia-max-props' }, '/og/rules/inertia-max-props.png'],
  [{ kind: 'collections', id: 'inertia-defaults' }, '/og/collections/inertia-defaults.png'],
] as const)('share image of %o', (page, path) => {
  expect(ogImagePath(page)).toBe(path);
});

test.each([
  ['https://lintroller.ai/', true],
  ['https://lintroller.ai/rules/inertia-max-props/', true],
  ['https://lintroller.ai/collections/', true],
  ['https://lintroller.ai/build/', false],
])('%s in the sitemap: %s', (url, expected) => {
  expect(inSitemap(url)).toBe(expected);
});
