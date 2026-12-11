import { z } from 'astro/zod';

const text = z.string().min(1).refine((value) => !value.includes('TODO'), 'Replace the TODO text.');

/** The frontmatter of `collections/<id>.md`. The body explains the set. */
export const collectionSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use a kebab-case id.'),
  title: text,
  author: text,
  rules: z.array(z.string()).min(1, 'List at least one rule.'),
  /** Option values by rule id, then by option name. The rule's own defaults apply to the options that a collection leaves out. */
  options: z.record(z.string(), z.record(z.string(), z.union([z.number(), z.string(), z.boolean()]))).default({}),
});

export type Collection = z.infer<typeof collectionSchema>;
