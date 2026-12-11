export type Example = { lang: string; code: string };

function firstCodeBlock(markdown: string, heading: string): Example {
  const section = markdown.split(new RegExp(`^## ${heading}\\s*$`, 'm'))[1]?.split(/^## /m)[0];
  const block = section?.match(/^```(\w*)\n([\s\S]*?)\n```/m);

  if (!block) {
    throw new Error(`The rule body has no code block under "## ${heading}".`);
  }

  return { lang: block[1] || 'text', code: block[2] };
}

/** The stage shows the two examples, so the build reads them from the Markdown body. */
export function examples(markdown: string): { bad: Example; good: Example } {
  return { bad: firstCodeBlock(markdown, 'Bad example'), good: firstCodeBlock(markdown, 'Good example') };
}

/** The info column shows the sections before the examples, because the stage shows the examples. */
export function proseHtml(html: string): string {
  return html.split('<h2 id="bad-example"')[0];
}
