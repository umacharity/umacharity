import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { PLACEHOLDER_SOURCE } from './lib/todo.mjs';

// IDs are the file path without extension, e.g. `en/project-one`, so the
// language folder is kept and the `slug` field never changes the ID.
const load = (base: string, pattern: string) =>
  glob({ base, pattern, generateId: ({ entry }) => entry.replace(/[.](md|ya?ml)$/, '') });

// ---------------------------------------------------------------------------
// Shared field types
// ---------------------------------------------------------------------------

/** A string that is exactly one {{TODO:...}} or {{IMG:...}} placeholder. */
const placeholder = z.string().regex(new RegExp(`^\\s*${PLACEHOLDER_SOURCE}\\s*$`), 'Must be a placeholder');

/** Real value of the given type, or a placeholder until the content arrives. */
const todoOr = <T extends z.ZodTypeAny>(schema: T) => z.union([schema, placeholder]);

/** Every image must have alt text. `src` is a path/URL, or an IMG placeholder. */
const image = z.object({
  src: z.string().min(1),
  alt: z.string().min(1, 'Alt text is required for every image'),
});

const seo = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  ogImage: image.optional(),
});

const urlOrPlaceholder = z.string().refine(
  (v) => /^https?:\/\//.test(v) || /^mailto:/.test(v) || new RegExp(PLACEHOLDER_SOURCE).test(v),
  'Must be a full URL (https://...) or a placeholder',
);

const titled = z.object({ title: z.string(), description: z.string() });

// Language is the first folder (e.g. `en/`) or the file name for single pages
// (`en.yaml`). Welsh (`cy`) can be added later without changing these schemas.

// ---------------------------------------------------------------------------
// Site-wide settings and interface wording
// ---------------------------------------------------------------------------

const settings = defineCollection({
  loader: load('./src/content/settings', 'site.yaml'),
  schema: z.object({
    charityName: z.string(),
    shortName: z.string(),
    tagline: z.string(),
    charityNumber: z.string(),
    companyNumber: z.string(),
    registeredAddress: z.string(),
    emails: z.array(z.object({ label: z.string(), address: z.string() })),
    phone: z.string().optional(),
    social: z.array(z.object({ platform: z.string(), url: urlOrPlaceholder })),
    contactForm: z.object({ endpoint: urlOrPlaceholder }),
    safeguardingPolicyUrl: urlOrPlaceholder,
    logo: image,
    funder: z.object({
      name: z.string(),
      logo: image,
      projects: z.array(z.object({ name: z.string(), status: z.enum(['current', 'previous']) })),
    }),
    defaultOgImage: image,
  }),
});

const ui = defineCollection({
  loader: load('./src/content/ui', '*.yaml'),
  schema: z.record(z.string(), z.string()),
});

// ---------------------------------------------------------------------------
// Single pages (one file per language)
// ---------------------------------------------------------------------------

const home = defineCollection({
  loader: load('./src/content/home', '*.yaml'),
  schema: z.object({
    seo,
    hero: z.object({ headline: z.string(), intro: z.string(), image }),
    mission: z.object({ heading: z.string(), summary: z.string() }),
    activities: z.array(titled),
    featuredProjects: z.array(z.string()), // project slugs
    featuredResources: z.array(z.string()), // resource slugs
    resourcesCallout: z.object({ heading: z.string(), text: z.string() }),
    programmeCallout: z.object({ heading: z.string(), text: z.string(), image }),
    contactStrip: z.object({ heading: z.string(), text: z.string() }),
  }),
});

const about = defineCollection({
  loader: load('./src/content/about', '*.yaml'),
  schema: z.object({
    seo,
    intro: z.string(),
    image,
    background: z.string(),
    mission: z.string(),
    values: z.array(titled),
    objectives: z.array(z.string()),
    expertise: z.array(titled),
    teamIntro: z.string(),
    trusteesIntro: z.string(),
  }),
});

const youth = defineCollection({
  loader: load('./src/content/youth', '*.yaml'),
  schema: z.object({
    seo,
    title: z.string(),
    tagline: z.string(),
    heroImage: image,
    overview: z.string(),
    keyFacts: z.array(z.object({ label: z.string(), value: z.string() })),
    objectives: z.array(z.string()),
    whoFor: z.object({ text: z.string(), eligibility: z.string() }),
    workshops: z.array(
      z.object({ title: z.string(), summary: z.string(), evidenceExamples: z.string(), when: z.string() }),
    ),
    challenges: z.array(z.object({ title: z.string(), summary: z.string() })),
    skillsIntro: z.string(),
    skills: z.array(z.object({ name: z.string(), description: z.string(), badge: image })),
    portfolio: z.object({ text: z.string() }),
    badges: z.object({ text: z.string(), howAwarded: z.string() }),
    certificate: z.object({ text: z.string(), image }),
    parents: z.object({ text: z.string(), consent: z.string(), contact: z.string() }),
    register: z.object({ text: z.string(), deadline: z.string(), buttonLabel: z.string(), buttonUrl: urlOrPlaceholder }),
    safeguarding: z.object({ text: z.string(), dsl: z.string(), reportConcern: z.string(), privacy: z.string() }),
  }),
});

const portfolio = defineCollection({
  loader: load('./src/content/portfolio', '*.yaml'),
  schema: z.object({
    seo,
    intro: z.string(),
    steps: z.array(titled),
    distribution: z.string(),
    lostLink: z.string(),
    sections: z.array(titled),
    example: z.object({
      heading: z.string(),
      text: z.string(),
      embedUrl: urlOrPlaceholder,
      embedTitle: z.string(),
    }),
    exampleEvidence: z.array(
      z.object({ section: z.string(), title: z.string(), text: z.string(), skills: z.array(z.string()) }),
    ),
    privacy: z.string(),
  }),
});

const contact = defineCollection({
  loader: load('./src/content/contact', '*.yaml'),
  schema: z.object({
    seo,
    intro: z.string(),
    formIntro: z.string(),
    responseTime: z.string(),
    privacyNote: z.string(),
  }),
});

// Privacy, cookies, accessibility, safeguarding. Markdown body.
const legal = defineCollection({
  loader: load('./src/content/legal', '**/*.md'),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    description: z.string(),
    lastUpdated: todoOr(z.date()),
    owner: z.enum(['charity', 'safeguarding']),
  }),
});

// ---------------------------------------------------------------------------
// Repeatable collections
// ---------------------------------------------------------------------------

const projects = defineCollection({
  loader: load('./src/content/projects', '**/*.md'),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    status: z.enum(['current', 'previous']),
    showFunderLogo: z.boolean().default(false),
    summary: z.string(),
    image,
    dates: z.string(),
    participation: z.string(),
    partners: z.array(z.string()),
    outcomes: z.string(),
    order: z.number().default(0),
  }),
});

const categories = defineCollection({
  loader: load('./src/content/categories', '**/*.yaml'),
  schema: z.object({ name: z.string(), description: z.string(), order: z.number().default(0) }),
});

const resources = defineCollection({
  loader: load('./src/content/resources', '**/*.md'),
  schema: z.object({
    title: z.string(),
    // Stable public URL. Never change it when a file is replaced.
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Lower-case letters, numbers and hyphens only'),
    description: z.string(),
    category: z.string(), // category file name, e.g. category-1
    format: z.enum(['PDF', 'Word', 'PowerPoint', 'Excel', 'ZIP', 'Other']),
    fileSize: z.string().min(1, 'File size is required, e.g. "4.2 MB"'),
    fileUrl: urlOrPlaceholder,
    isLarge: z.boolean().default(false),
    published: todoOr(z.date()),
    cover: image.optional(),
  }),
});

const news = defineCollection({
  loader: load('./src/content/news', '**/*.md'),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    date: todoOr(z.date()),
    summary: z.string(),
    image,
    youthProgramme: z.boolean().default(false),
  }),
});

const team = defineCollection({
  loader: load('./src/content/team', '**/*.yaml'),
  schema: z.object({
    name: z.string(),
    role: z.string(),
    group: z.enum(['staff', 'trustee']),
    bio: z.string(),
    photo: image.optional(),
    order: z.number().default(0),
  }),
});

export const collections = {
  settings, ui, home, about, youth, portfolio, contact, legal,
  projects, categories, resources, news, team,
};
