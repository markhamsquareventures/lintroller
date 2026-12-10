import { z } from 'astro/zod';

// The new-rule scaffold writes TODO text, so a rule fails this check until its author fills it in.
const text = z.string().min(1).refine((value) => !value.includes('TODO'), 'Replace the TODO text.');

export const ruleSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use a kebab-case id.'),
    title: text,
    summary: text,
    layer: z.enum(['frontend', 'backend', 'cross-boundary']),
    concern: z.enum(['architecture', 'ui', 'security', 'testing']),
    engine: z.enum(['phpstan', 'js']),
    helpers: z.array(z.string()).default([]),
    options: z
      .array(
        z.strictObject({
          name: z.string(),
          type: z.enum(['integer', 'string', 'boolean']),
          default: z.union([z.number(), z.string(), z.boolean()]),
          description: text,
        }),
      )
      .default([]),
    status: z.enum(['active', 'deprecated']).default('active'),
    replaced_by: z.string().optional(),
    author: text,
    source: z.url().optional(),
    since: z.coerce.date(),
  })
  .refine((rule) => rule.status !== 'deprecated' || rule.replaced_by, {
    message: 'A deprecated rule needs replaced_by.',
    path: ['replaced_by'],
  });
