import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const date = z.iso.date();
const text = z.string().trim().min(1);

export const collections = {
  authors: defineCollection({
    loader: glob({ base: './data/authors', pattern: '*.md' }),
    schema: z.strictObject({
      name: text,
      avatar: z.string().startsWith('/static/').optional(),
      occupation: text.optional(),
      company: text.optional(),
      email: z.email().optional(),
      linkedin: z.httpUrl().optional(),
      github: z.httpUrl().optional(),
    }),
  }),
  prayers: defineCollection({
    loader: glob({
      base: './data/prayer',
      pattern: '**/*.md',
      generateId: ({ entry }) => entry.slice(0, -3),
    }),
    schema: z.strictObject({
      title: text,
      date,
      lastmod: date.optional(),
      summary: text,
      tags: z.array(text),
      draft: z.boolean().default(false),
      authors: z.array(reference('authors')).nonempty().optional(),
      source: z.httpUrl().optional(),
    }),
  }),
};
