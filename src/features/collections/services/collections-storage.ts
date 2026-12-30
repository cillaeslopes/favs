import AsyncStorage from '@react-native-async-storage/async-storage'

import { DEFAULT_COLLECTION_COLOR, toCollectionColor } from '@/theme'

import { DEFAULT_COLLECTION_ICON, toCollectionIcon } from '../icons'
import type { Collection, CollectionGroup } from '../types'

/** AsyncStorage key of the collections and their groups. */
export const COLLECTIONS_STORAGE_KEY = 'favs.collections'

/** Bump when the stored shape changes, and migrate older versions in `loadCollections`. */
const STORAGE_VERSION = 1

export type StoredCollections = {
  collections: Collection[]
  groups: CollectionGroup[]
}

const EMPTY: StoredCollections = { collections: [], groups: [] }

/**
 * Reads the collections and groups. Never rejects: nothing stored, unreadable storage or unknown
 * data give empty lists. Invalid entries are skipped; an unknown icon or color falls back to the
 * default, and a group that no longer exists is dropped from its collections.
 */
export async function loadCollections(): Promise<StoredCollections> {
  let raw: string | null = null
  try {
    raw = await AsyncStorage.getItem(COLLECTIONS_STORAGE_KEY)
  } catch {
    return EMPTY
  }
  if (raw === null) {
    return EMPTY
  }

  let stored: unknown
  try {
    stored = JSON.parse(raw)
  } catch {
    return EMPTY
  }
  if (
    !isRecord(stored) ||
    stored.version !== STORAGE_VERSION ||
    !Array.isArray(stored.collections) ||
    !Array.isArray(stored.groups)
  ) {
    return EMPTY
  }

  const groups = stored.groups.filter(isGroup)
  const groupIds = new Set(groups.map(group => group.id))
  const collections = stored.collections
    .filter(isCollectionShape)
    .map(collection => sanitize(collection, groupIds))
  return { collections, groups }
}

/** Replaces the stored collections and groups. Rejects when storage fails. */
export async function saveCollections(data: StoredCollections): Promise<void> {
  await AsyncStorage.setItem(
    COLLECTIONS_STORAGE_KEY,
    JSON.stringify({ version: STORAGE_VERSION, ...data })
  )
}

type CollectionShape = Record<string, unknown> & {
  id: string
  name: string
  createdAt: string
}

function sanitize(value: CollectionShape, groupIds: Set<string>): Collection {
  const groupId =
    typeof value.groupId === 'string' && groupIds.has(value.groupId) ?
      value.groupId
    : undefined
  return {
    id: value.id,
    name: value.name,
    icon: toCollectionIcon(value.icon) ?? DEFAULT_COLLECTION_ICON,
    color: toCollectionColor(value.color) ?? DEFAULT_COLLECTION_COLOR,
    ...(groupId ? { groupId } : {}),
    createdAt: value.createdAt,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isCollectionShape(value: unknown): value is CollectionShape {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.createdAt === 'string'
  )
}

function isGroup(value: unknown): value is CollectionGroup {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string'
  )
}
