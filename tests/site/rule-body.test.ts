import { describe, expect, test } from 'vitest';
import { examples, proseHtml } from '../../site/src/lib/rule-body.ts';
import { spring } from '../../site/src/lib/spring.ts';

const body = `## Why

Text.

## Do instead

More text.

## Bad example

\`\`\`php
$invoice->update(['paid_at' => now()]);
\`\`\`

## Good example

Some words first.

\`\`\`php
$invoice->markPaid();
$invoice->save();
\`\`\`
`;

describe('examples', () => {
  test('the first code block under each example heading', () => {
    expect(examples(body)).toEqual({
      bad: { lang: 'php', code: "$invoice->update(['paid_at' => now()]);" },
      good: { lang: 'php', code: '$invoice->markPaid();\n$invoice->save();' },
    });
  });

  test('a missing example fails the build with a clear message', () => {
    expect(() => examples('## Why\n\nText.\n')).toThrow('Bad example');
  });
});

describe('proseHtml', () => {
  test('the HTML before the Bad example heading', () => {
    const html = '<h2 id="why">Why</h2><p>A</p><h2 id="do-instead">Do instead</h2><p>B</p><h2 id="bad-example">Bad example</h2><pre>x</pre>';

    expect(proseHtml(html)).toBe('<h2 id="why">Why</h2><p>A</p><h2 id="do-instead">Do instead</h2><p>B</p>');
  });

  test('HTML with no example heading stays whole', () => {
    expect(proseHtml('<p>A</p>')).toBe('<p>A</p>');
  });
});

describe('spring', () => {
  const values = (easing: string) => easing.slice('linear('.length, -1).split(', ').map(Number);

  test('it starts at 0 and ends at 1', () => {
    const points = values(spring(400).easing);

    expect(points[0]).toBe(0);
    expect(points.at(-1)).toBe(1);
  });

  test('it overshoots a little, then settles', () => {
    const points = values(spring(400).easing);
    const peak = Math.max(...points);

    expect(peak).toBeGreaterThan(1);
    expect(peak).toBeLessThan(1.03);
  });

  test('the duration is the one asked for', () => {
    expect(spring(400).duration).toBe(400);
  });
});
