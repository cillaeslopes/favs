import type { SavedLink } from '../types';

export const TAG_MAX_LENGTH = 30;

/** A tag in use, with how many links have it. */
export type TagUsage = { tag: string; count: number };

function compose(text: string): string {
  // Guarded in case the JS engine lacks `normalize`.
  return typeof text.normalize === 'function' ? text.normalize('NFC') : text;
}

/**
 * What the user typed, as a tag: without a leading `#`, surrounding spaces or repeated inner
 * spaces, and at most `TAG_MAX_LENGTH` characters. Null when nothing is left.
 */
export function normalizeTag(input: string): string | null {
  const tag = compose(input)
    .trim()
    .replace(/^#+/, '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, TAG_MAX_LENGTH)
    .trim();
  return tag || null;
}

/** Identity of a tag: case doesn't count, accents do ("Café" = "café" ≠ "cafe"). */
export function tagKey(tag: string): string {
  return compose(tag).toLowerCase();
}

/** Key for searching: case and accents don't count, so "cafe" finds "Café". */
function searchKey(text: string): string {
  const decomposed = typeof text.normalize === 'function' ? text.normalize('NFD') : text;
  return decomposed.replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Every tag in use, most used first (then A→Z). Tags that differ only in case count as one,
 * spelled as the most used spelling.
 */
export function tagUsage(links: readonly SavedLink[]): TagUsage[] {
  const byKey = new Map<string, Map<string, number>>();
  for (const link of links) {
    // A link counts once per tag, even if it lists it twice in different cases.
    const linkTags = new Map<string, string>();
    for (const spelling of link.tags) {
      const key = tagKey(spelling);
      if (!linkTags.has(key)) linkTags.set(key, spelling);
    }
    for (const [key, spelling] of linkTags) {
      const spellings = byKey.get(key) ?? new Map<string, number>();
      spellings.set(spelling, (spellings.get(spelling) ?? 0) + 1);
      byKey.set(key, spellings);
    }
  }
  return [...byKey.values()]
    .map((spellings) => {
      const [tag] = [...spellings.entries()].sort((a, b) => b[1] - a[1])[0];
      const count = [...spellings.values()].reduce((sum, n) => sum + n, 0);
      return { tag, count };
    })
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/**
 * Autocomplete: known tags matching `query` (case and accents ignored), leaving out those already
 * chosen. Tags starting with the query come first, then the ones containing it; each group by use.
 * An empty query suggests the most used tags.
 */
export function suggestTags(
  query: string,
  known: readonly TagUsage[],
  chosen: readonly string[],
  limit = 6,
): string[] {
  const taken = new Set(chosen.map(tagKey));
  const available = known.filter(({ tag }) => !taken.has(tagKey(tag)));
  const q = searchKey(normalizeTag(query) ?? '');
  if (!q) return available.slice(0, limit).map(({ tag }) => tag);

  const starts: string[] = [];
  const contains: string[] = [];
  for (const { tag } of available) {
    const key = searchKey(tag);
    if (key.startsWith(q)) starts.push(tag);
    else if (key.includes(q)) contains.push(tag);
  }
  return [...starts, ...contains].slice(0, limit);
}

/**
 * Adds a typed tag to `chosen`. Reuses the spelling of a known tag with the same identity, and
 * ignores empty input and tags already chosen.
 */
export function addTag(
  chosen: readonly string[],
  input: string,
  known: readonly TagUsage[],
): string[] {
  const tag = normalizeTag(input);
  if (!tag) return [...chosen];
  const key = tagKey(tag);
  if (chosen.some((existing) => tagKey(existing) === key)) return [...chosen];
  const spelling = known.find((usage) => tagKey(usage.tag) === key)?.tag ?? tag;
  return [...chosen, spelling];
}
