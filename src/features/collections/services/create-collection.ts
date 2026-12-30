import type { Collection, CollectionGroup, NewCollection } from '../types'

function newId(now: Date): string {
  return `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Builds a collection from the form values. `now` is injectable for tests. */
export function createCollection(
  draft: NewCollection,
  now: Date = new Date()
): Collection {
  return {
    id: newId(now),
    name: draft.name,
    icon: draft.icon,
    color: draft.color,
    ...(draft.groupId ? { groupId: draft.groupId } : {}),
    createdAt: now.toISOString(),
  }
}

export function createGroup(
  name: string,
  now: Date = new Date()
): CollectionGroup {
  return { id: newId(now), name }
}
