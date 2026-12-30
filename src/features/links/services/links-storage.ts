import AsyncStorage from '@react-native-async-storage/async-storage'

import { toPlaceholderColor } from '@/theme'

import type { SavedLink } from '../types'

/** Where older versions saved the links. They're now in the account. */
export const LINKS_STORAGE_KEY = 'favs.links'

const STORAGE_VERSION = 1

/**
 * Reads the links an older version left on the phone. Never rejects: nothing stored, unreadable storage or unknown data all
 * give an empty list, and entries that aren't valid links are skipped.
 */
export async function loadLocalLinks(): Promise<SavedLink[]> {
  let raw: string | null = null
  try {
    raw = await AsyncStorage.getItem(LINKS_STORAGE_KEY)
  } catch {
    return []
  }
  if (raw === null) {
    return []
  }

  let stored: unknown
  try {
    stored = JSON.parse(raw)
  } catch {
    return []
  }
  if (
    !isRecord(stored) ||
    stored.version !== STORAGE_VERSION ||
    !Array.isArray(stored.links)
  ) {
    return []
  }
  return stored.links
    .filter(isSavedLink)
    .map(withoutUnknownColor)
    .map(withValidCollections)
}

export async function clearLocalLinks(): Promise<void> {
  await AsyncStorage.removeItem(LINKS_STORAGE_KEY)
}

/**
 * Star colors are kept as `#RRGGBB`: older named ones (e.g. `teal`) become their exact color, and
 * an unreadable one is dropped, so the link falls back to the color derived from its id.
 */
function withoutUnknownColor(link: SavedLink): SavedLink {
  if (link.placeholderColor === undefined) {
    return link
  }
  const color = toPlaceholderColor(link.placeholderColor)
  if (color) {
    return { ...link, placeholderColor: color }
  }
  const { placeholderColor: _unknown, ...rest } = link
  return rest
}

/** Collection ids must be a list of strings; anything else is dropped (the link stays). */
function withValidCollections(link: SavedLink): SavedLink {
  const ids: unknown = link.collectionIds
  if (ids === undefined) {
    return link
  }
  if (Array.isArray(ids) && ids.every(id => typeof id === 'string')) {
    return link
  }
  const { collectionIds: _invalid, ...rest } = link
  return rest
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isSavedLink(value: unknown): value is SavedLink {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.url === 'string' &&
    (value.imageUrl === undefined || typeof value.imageUrl === 'string') &&
    Array.isArray(value.tags) &&
    value.tags.every(tag => typeof tag === 'string') &&
    typeof value.createdAt === 'string'
  )
}
