import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { collectionSchema } from './collection-schema';
import { ruleSchema } from './rule-schema';

export const collections = {
  rules: defineCollection({
    loader: glob({ pattern: '*/rule.md', base: '../rules', generateId: ({ data }) => String(data.id) }),
    schema: ruleSchema,
  }),
  collections: defineCollection({
    loader: glob({ pattern: '*.md', base: '../collections', generateId: ({ data }) => String(data.id) }),
    schema: collectionSchema,
  }),
};
