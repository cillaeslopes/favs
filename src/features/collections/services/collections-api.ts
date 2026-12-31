import { apiRequest } from '@/lib/api'
import { DEFAULT_COLLECTION_COLOR, toCollectionColor } from '@/theme'

import { DEFAULT_COLLECTION_ICON, toCollectionIcon } from '../icons'
import type { Collection, CollectionGroup, NewCollection } from '../types'
import type { CollectionsData } from './collections-storage'

/** A collection as the API returns it. */
export type ApiCollection = {
  id: string
  name: string
  icon: string
  color: string
  groupId?: string
  createdAt: string
}

export function toCollection(collection: ApiCollection): Collection {
  return {
    id: collection.id,
    name: collection.name,
    icon: toCollectionIcon(collection.icon) ?? DEFAULT_COLLECTION_ICON,
    color: toCollectionColor(collection.color) ?? DEFAULT_COLLECTION_COLOR,
    ...(collection.groupId ? { groupId: collection.groupId } : {}),
    createdAt: collection.createdAt,
  }
}

/** The account's collections, oldest first, and groups. */
export async function fetchCollections(): Promise<CollectionsData> {
  const [collections, groups] = await Promise.all([
    apiRequest<ApiCollection[]>('GET', '/collections'),
    apiRequest<CollectionGroup[]>('GET', '/groups'),
  ])
  return {
    collections: collections
      .map(toCollection)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    groups,
  }
}

/** Rejects with a 409 `ApiError` if the name is taken. */
export async function createCollection(
  draft: NewCollection
): Promise<Collection> {
  return toCollection(
    await apiRequest<ApiCollection>('POST', '/collections', draft)
  )
}

/** Rejects with a 409 `ApiError` if another collection has the name. */
export async function updateCollection(
  id: string,
  { groupId, ...draft }: NewCollection
): Promise<Collection> {
  return toCollection(
    await apiRequest<ApiCollection>('PATCH', `/collections/${id}`, {
      ...draft,
      groupId: groupId ?? null,
    })
  )
}

/** The links in them are kept. */
export async function deleteCollections(ids: readonly string[]): Promise<void> {
  await apiRequest('POST', '/collections/delete', { ids })
}

export async function moveCollections(
  ids: readonly string[],
  groupId: string | undefined
): Promise<void> {
  await apiRequest('POST', '/collections/move', {
    ids,
    groupId: groupId ?? null,
  })
}

/** The group with this name, created only if there is none. */
export function findOrCreateGroup(name: string): Promise<CollectionGroup> {
  return apiRequest<CollectionGroup>('POST', '/groups', { name })
}
