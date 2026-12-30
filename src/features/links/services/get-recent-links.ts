import type { SavedLink } from '../types'

/** Links sorted by creation date, newest first. Doesn't mutate the input. */
export function getRecentLinks(
  links: readonly SavedLink[],
  limit?: number
): SavedLink[] {
  const sorted = [...links].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  )
  return limit === undefined ? sorted : sorted.slice(0, limit)
}
