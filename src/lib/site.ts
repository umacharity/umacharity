import { getCollection, getEntry, type CollectionKey } from 'astro:content';
import { asPlaceholder } from './todo.mjs';

export const LANGS = ['en'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'en';

/**
 * Prefix a site-relative path ("/about/") with the base path, which is "/<repo>/"
 * on github.io and "/" on a custom domain. Full URLs are returned unchanged.
 */
export function withBase(path: string): string {
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}${path}`;
}

/** Path for a page in a given language (English has no prefix), including the base path. */
export function localePath(lang: Lang, path: string): string {
  return withBase(lang === DEFAULT_LANG ? path : `/${lang}${path}`);
}

export async function getUi(lang: Lang) {
  const entry = (await getEntry('ui', lang)) ?? (await getEntry('ui', DEFAULT_LANG));
  return entry!.data as Record<string, string>;
}

export async function getSettings() {
  return (await getEntry('settings', 'site'))!.data;
}

/** Single-page content for a language, falling back to English. */
export async function getPage<C extends 'home' | 'about' | 'youth' | 'portfolio' | 'contact'>(c: C, lang: Lang) {
  const entry = (await getEntry(c, lang)) ?? (await getEntry(c, DEFAULT_LANG));
  return entry!;
}

/** Entries of a multi-file collection in one language (`<lang>/...`). */
export async function getLocalised<C extends CollectionKey>(c: C, lang: Lang) {
  return (await getCollection(c)).filter((e) => e.id.startsWith(`${lang}/`));
}

/** Sort key for a date that may still be a placeholder (placeholders sort last). */
export function dateValue(d: Date | string): number {
  return d instanceof Date ? d.getTime() : 0;
}

/** True if a value is a real value, not a placeholder. */
export function isReal(v: unknown): boolean {
  return typeof v === 'string' ? v.trim() !== '' && !asPlaceholder(v) : v != null;
}

/** A resource category by its file name, in the given language. */
export async function getCategory(slug: string, lang: Lang) {
  return (await getEntry('categories', `${lang}/${slug}`)) ?? (await getEntry('categories', `${DEFAULT_LANG}/${slug}`));
}

/** Entries picked by slug (e.g. featured items), in the order given. Unknown slugs are skipped. */
export async function getBySlugs<C extends 'projects' | 'resources'>(c: C, lang: Lang, slugs: string[]) {
  const all = await getLocalised(c, lang);
  return slugs.map((s) => all.find((e) => e.data.slug === s)).filter((e): e is NonNullable<typeof e> => !!e);
}
