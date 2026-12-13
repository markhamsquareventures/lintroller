import { Resvg } from '@resvg/resvg-js';
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createElement as h, type ReactNode } from 'react';
import satori from 'satori';
import { indexHeading, ruleCount } from '../../lib/labels';

type Card = { eyebrow: string; title: string; text: string; code?: string };

/** One share image for each rule and collection, and `default` for the other pages. The paths match `ogImagePath`. */
export const getStaticPaths = (async () => {
  const rules = await getCollection('rules');
  const collections = await getCollection('collections');

  return [
    { params: { path: 'default' }, props: { eyebrow: 'Lint rules for Laravel, Inertia and React', title: indexHeading.h1, text: indexHeading.intro } },
    ...rules.map((rule) => ({
      params: { path: `rules/${rule.data.id}` },
      props: { eyebrow: 'Lint rule', title: rule.data.title, text: rule.data.summary, code: rule.data.snippet.bad },
    })),
    ...collections.map((collection) => ({
      params: { path: `collections/${collection.data.id}` },
      props: { eyebrow: 'Collection', title: collection.data.title, text: `A collection of ${ruleCount(collection.data.rules.length)} by ${collection.data.author}.` },
    })),
  ];
}) satisfies GetStaticPaths;

// Satori reads WOFF, not WOFF2, so the images use the static Fontsource files. The build runs in the site folder.
const fontFile = (name: string) => readFile(join(process.cwd(), 'node_modules/@fontsource', name));

const colors = { surface: '#0b0b0b', raised: '#1d1d1d', line: '#ffffff1f', ink: '#ffffff', muted: '#ffffff99' };

function card({ eyebrow, title, text, code }: Card): ReactNode {
  // Satori adds padding outside a 100% box, so the content is inset with absolute edges.
  return h(
    'div',
    { style: { display: 'flex', width: '100%', height: '100%', background: colors.surface, color: colors.ink, fontFamily: 'Inter' } },
    h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', position: 'absolute', top: 72, right: 72, bottom: 72, left: 72 } },
    h(
      'div',
      { style: { display: 'flex', justifyContent: 'space-between', fontSize: 28 } },
      h('span', { style: { fontWeight: 600 } }, 'Lint Roller'),
      h('span', { style: { color: colors.muted } }, eyebrow),
    ),
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', marginTop: 'auto', gap: 24 } },
      h('div', { style: { fontSize: 68, fontWeight: 600, letterSpacing: -2, lineHeight: 1.1 } }, title),
      h('div', { style: { fontSize: 32, color: colors.muted, lineHeight: 1.4 } }, text),
      code
        ? h(
            'div',
            {
              style: {
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                marginTop: 16,
                padding: 28,
                borderRadius: 16,
                border: `2px solid ${colors.line}`,
                background: colors.raised,
              },
            },
            h('span', { style: { fontSize: 22, color: colors.muted } }, 'Flagged'),
            h('span', { style: { fontFamily: 'Geist Mono', fontSize: 26, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' } }, code),
          )
        : null,
    ),
    ),
  );
}

export const GET: APIRoute = async ({ props }) => {
  const [regular, semibold, mono] = await Promise.all([
    fontFile('inter/files/inter-latin-400-normal.woff'),
    fontFile('inter/files/inter-latin-600-normal.woff'),
    fontFile('geist-mono/files/geist-mono-latin-400-normal.woff'),
  ]);

  const svg = await satori(card(props as Card), {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Inter', data: regular, weight: 400, style: 'normal' },
      { name: 'Inter', data: semibold, weight: 600, style: 'normal' },
      { name: 'Geist Mono', data: mono, weight: 400, style: 'normal' },
    ],
  });
  const png = new Resvg(svg).render().asPng();

  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
