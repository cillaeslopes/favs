import type { SavedLink } from '../types'

/** How many links each collection has, by collection id. Collections with none are absent. */
export function countLinksByCollection(
  links: readonly SavedLink[]
): Map<string, number> {
  const counts = new Map<string, number>()
  for (const link of links) {
    for (const id of new Set(link.collectionIds ?? [])) {
      counts.set(id, (counts.get(id) ?? 0) + 1)
    }
  }
  return counts
}
