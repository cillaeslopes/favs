import type { NewLink, SavedLink } from '../types'

/** Builds a saved link from the form values. `now` is injectable for tests. */
export function createLink(draft: NewLink, now: Date = new Date()): SavedLink {
  return {
    id: `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    title: draft.title,
    url: draft.url,
    ...(draft.imageUrl ? { imageUrl: draft.imageUrl } : {}),
    placeholderColor: draft.placeholderColor,
    ...(draft.collectionIds?.length ?
      { collectionIds: draft.collectionIds }
    : {}),
    tags: draft.tags ?? [],
    createdAt: now.toISOString(),
  }
}
