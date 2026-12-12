import { Resvg } from '@resvg/resvg-js';
import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/** iOS does not use an SVG icon, so the build draws the favicon at the 180px home-screen size. */
export const GET: APIRoute = async () => {
  const svg = await readFile(join(process.cwd(), 'public/favicon.svg'));
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 180 } }).render().asPng();

  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
