import type { SavedLink } from '../types'
import { searchKey } from './search-key'

export const TAG_MAX_LENGTH = 30

/** A tag in use, with how many links have it. */
export type TagUsage = { tag: string; count: number }

function compose(text: string): string {
  // Guarded in case the JS engine lacks `normalize`.
  return typeof text.normalize === 'function' ? text.normalize('NFC') : text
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
    .trim()
  return tag || null
}

/** Identity of a tag: case doesn't count, accents do ("Café" = "café" ≠ "cafe"). */
export function tagKey(tag: string): string {
  return compose(tag).toLowerCase()
}

/**
 * Every tag in use, most used first (then A→Z). Tags that differ only in case count as one,
 * spelled as the most used spelling.
 */
export function tagUsage(links: readonly SavedLink[]): TagUsage[] {
  const byKey = new Map<string, Map<string, number>>()
  for (const link of links) {
    // A link counts once per tag, even if it lists it twice in different cases.
    const linkTags = new Map<string, string>()
    for (const spelling of link.tags) {
      const key = tagKey(spelling)
      if (!linkTags.has(key)) {
        linkTags.set(key, spelling)
      }
    }
    for (const [key, spelling] of linkTags) {
      const spellings = byKey.get(key) ?? new Map<string, number>()
      spellings.set(spelling, (spellings.get(spelling) ?? 0) + 1)
      byKey.set(key, spellings)
    }
  }
  return [...byKey.values()]
    .map(spellings => {
      const [tag] = [...spellings.entries()].sort((a, b) => b[1] - a[1])[0]
      const count = [...spellings.values()].reduce((sum, n) => sum + n, 0)
      return { tag, count }
    })
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}

/**
 * Tags matching a search (case, accents and a leading `#` ignored): those starting with it first,
 * then those containing it, each group in `known`'s order (most used first). An empty search
 * matches everything.
 */
export function matchTags(
  query: string,
  known: readonly TagUsage[]
): TagUsage[] {
  const q = searchKey(normalizeTag(query) ?? '')
  if (!q) {
    return [...known]
  }

  const starts: TagUsage[] = []
  const contains: TagUsage[] = []
  for (const usage of known) {
    const key = searchKey(usage.tag)
    if (key.startsWith(q)) {
      starts.push(usage)
    } else if (key.includes(q)) {
      contains.push(usage)
    }
  }
  return [...starts, ...contains]
}

/**
 * Autocomplete: known tags matching `query` (see `matchTags`), leaving out those already chosen.
 * An empty query suggests the most used tags.
 */
export function suggestTags(
  query: string,
  known: readonly TagUsage[],
  chosen: readonly string[],
  limit = 6
): string[] {
  const taken = new Set(chosen.map(tagKey))
  return matchTags(query, known)
    .filter(({ tag }) => !taken.has(tagKey(tag)))
    .slice(0, limit)
    .map(({ tag }) => tag)
}

/** Whether the link has this tag (case doesn't count, see `tagKey`). */
export function hasTag(
  link: { tags: readonly string[] },
  tag: string
): boolean {
  const key = tagKey(tag)
  return link.tags.some(item => tagKey(item) === key)
}

/** A tag offered as a filter, and whether it's on. */
export type TagFilterOption = { tag: string; selected: boolean }

/** The links that have every one of these tags. No tags: all the links. */
export function filterByTags(
  links: readonly SavedLink[],
  tags: readonly string[]
): SavedLink[] {
  return links.filter(link => tags.every(tag => hasTag(link, tag)))
}

/**
 * The tags to offer as filters for these links, most used first: the chosen ones, and those that
 * still leave some link if added to them.
 */
export function tagFilterOptions(
  links: readonly SavedLink[],
  chosen: readonly string[]
): TagFilterOption[] {
  const chosenKeys = new Set(chosen.map(tagKey))
  const matchingKeys = new Set(
    filterByTags(links, chosen).flatMap(link => link.tags.map(tagKey))
  )
  return tagUsage(links)
    .map(({ tag }) => ({ tag, selected: chosenKeys.has(tagKey(tag)) }))
    .filter(({ tag, selected }) => selected || matchingKeys.has(tagKey(tag)))
}

/**
 * Adds a typed tag to `chosen`. Reuses the spelling of a known tag with the same identity, and
 * ignores empty input and tags already chosen.
 */
export function addTag(
  chosen: readonly string[],
  input: string,
  known: readonly TagUsage[]
): string[] {
  const tag = normalizeTag(input)
  if (!tag) {
    return [...chosen]
  }
  const key = tagKey(tag)
  if (chosen.some(existing => tagKey(existing) === key)) {
    return [...chosen]
  }
  const spelling = known.find(usage => tagKey(usage.tag) === key)?.tag ?? tag
  return [...chosen, spelling]
}
