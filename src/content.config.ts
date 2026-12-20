import fs from "node:fs";
import path from "node:path";
import { defineCollection, reference } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "zod";
import { RESOURCE_TYPE_KEYS } from "./data/resource-types";

// `draft: true` on any entry → shown with a "Draft" badge in `npm run dev`,
// left out of the live site (`npm run build`). Use it for examples and WIP.
const draft = z.boolean().default(false);

const people = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/people" }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      role: z.string().optional(),
      group: z.enum(["Faculty", "Researchers", "Staff", "Students", "Alumni"]),
      headshot: image().optional(),
      links: z.preprocess(
        (v) => v ?? {},
        z.strictObject({
          email: z.email().optional(),
          website: z.url().optional(),
          scholar: z.url().optional(),
          orcid: z.url().optional(),
          linkedin: z.url().optional(),
          github: z.url().optional(),
        }),
      ),
      order: z.number().default(0),
      draft,
    }),
});

const publications = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/publications" }),
  schema: z.object({
    title: z.string(),
    authors: z.array(z.string()),
    year: z.number(),
    journal: z.string().optional(),
    doi: z.string().optional(),
    pmid: z.string().optional(),
    url: z.url().optional(),
    tags: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
    draft,
  }),
});

const grants = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/grants" }),
  schema: z.object({
    title: z.string(),
    funder: z.string(),
    deadline: z.coerce.date(),
    opportunityNumber: z.string().optional(),
    amount: z.string().optional(),
    url: z.url().optional(),
    note: z.string().optional(),
    draft,
  }),
});

const monthDay = z.string().regex(/^\d{2}-\d{2}$/, 'Use "MM-DD", e.g. "02-05"');

const recurring = defineCollection({
  loader: file("./src/data/recurring-deadlines.yaml"),
  schema: z
    .object({
      title: z.string(),
      funder: z.string(),
      url: z.url().optional(),
      yearly: z.array(monthDay).default([]),
      monthly: z.array(z.number().int().min(1).max(31)).default([]),
      start: z.coerce.date().optional(),
      end: z.coerce.date().optional(),
      shiftWeekends: z.boolean().default(false),
      note: z.string().optional(),
      draft,
    })
    .refine((d) => d.yearly.length || d.monthly.length, "Give at least one yearly or monthly date"),
});

const discovered = defineCollection({
  loader: async () => {
    const dir = "./src/data/feeds";
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .flatMap((f) => {
        const feed = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
        const feedName = path.basename(f, ".json");
        return (feed.items ?? []).map((item: { id: string }) => ({
          ...item,
          id: `${feedName}--${item.id}`,
          feed: feed.source ?? feedName,
        }));
      });
  },
  schema: z.object({
    title: z.string(),
    funder: z.string(),
    number: z.string().optional(),
    deadline: z.coerce.date(),
    estimated: z.boolean().default(false),
    status: z.string().optional(),
    awardCeiling: z.number().optional(),
    url: z.url().optional(),
    interests: z.array(z.string()).default([]),
    score: z.number().optional(),
    feed: z.string(),
  }),
});

const talks = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/talks" }),
  schema: z.object({
    title: z.string(),
    speakers: z.array(z.string()),
    event: z.string(),
    date: z.coerce.date(),
    venue: z.string().optional(),
    city: z.string(),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    kind: z.enum(["talk", "poster", "keynote", "workshop", "panel"]).default("talk"),
    url: z.url().optional(),
    slides: z.url().optional(),
    draft,
  }),
});

const resources = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/resources" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      type: z.enum(RESOURCE_TYPE_KEYS),
      description: z.string(),
      url: z.url(),
      date: z.coerce.date().optional(),
      image: image().optional(),
      source: z.string().optional(),
      duration: z.string().optional(),
      links: z
        .object({
          repo: z.url().optional(),
          docs: z.url().optional(),
          demo: z.url().optional(),
        })
        .default({}),
      tags: z.array(z.string()).default([]),
      people: z.array(reference("people")).default([]),
      publications: z.array(reference("publications")).default([]),
      featured: z.boolean().default(false),
      draft,
    }),
});

export const collections = { people, publications, grants, recurring, discovered, talks, resources };
