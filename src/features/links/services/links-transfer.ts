import type {
  Collection,
  CollectionGroup,
  CollectionSpec,
} from '@/features/collections'

import type { SavedLink } from '../types'
import { normalizeUrl } from './normalize-url'
import { normalizeTag } from './tags'

/** A collection a link belongs to, in an export file: enough to recreate it elsewhere. */
export type ExportedCollection = {
  name: string
  icon: string
  color: string
  /** Name of its group, if any. */
  group?: string
}

/**
 * One link in an export file. The file is a JSON array of these. Images stored on the device
 * aren't portable, so only web image URLs are exported.
 */
export type ExportedLink = {
  url: string
  title: string
  tags: string[]
  /** ISO 8601 date the link was saved. */
  createdAt: string
  imageUrl?: string
  /** Only when the link is in collections. */
  collections?: ExportedCollection[]
}

/** An entry read from an import file: like an exported link, but the date may be missing. */
export type ImportedLink = Omit<ExportedLink, 'createdAt'> & {
  createdAt?: string
}

/** The export file's contents for these links (newest first is up to the caller). */
export function buildExport(
  links: readonly SavedLink[],
  collections: readonly Collection[],
  groups: readonly CollectionGroup[]
): ExportedLink[] {
  const byId = new Map(
    collections.map(collection => [collection.id, collection])
  )
  const groupNames = new Map(groups.map(group => [group.id, group.name]))

  return links.map(link => {
    const inCollections = (link.collectionIds ?? []).flatMap(
      (id): ExportedCollection[] => {
        const collection = byId.get(id)
        if (!collection) {
          return []
        }
        const group =
          collection.groupId ? groupNames.get(collection.groupId) : undefined
        return [
          {
            name: collection.name,
            icon: collection.icon,
            color: collection.color,
            ...(group ? { group } : {}),
          },
        ]
      }
    )
    return {
      url: link.url,
      title: link.title,
      tags: [...link.tags],
      createdAt: link.createdAt,
      ...(link.imageUrl && /^https?:\/\//i.test(link.imageUrl) ?
        { imageUrl: link.imageUrl }
      : {}),
      ...(inCollections.length > 0 ? { collections: inCollections } : {}),
    }
  })
}

/** Extension of export files. The contents are JSON; the extension marks them as Favs files. */
export const EXPORT_FILE_EXTENSION = 'fav'

/**
 * The file name for an export made on this date, e.g. `favs-links-2026-11-27.fav`. `prefix` names
 * other kinds of export (e.g. `favs-backup`).
 */
export function exportFileName(
  now: Date = new Date(),
  prefix = 'favs-links'
): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${prefix}-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.${EXPORT_FILE_EXTENSION}`
}

/**
 * Reads an export file. Null when it isn't a JSON array, or when it has entries but none is a
 * link. Entries without a usable web URL are skipped; other fields are cleaned up (a missing
 * title becomes the URL, invalid tags, dates, images and collections are dropped).
 */
export function parseImport(text: string): ImportedLink[] | null {
  let data: unknown
  try {
    // Some apps save text with a byte order mark, which JSON.parse rejects.
    data = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    return null
  }
  if (!Array.isArray(data)) {
    return null
  }
  const links = data.flatMap((entry): ImportedLink[] => {
    const link = parseLink(entry)
    return link ? [link] : []
  })
  return data.length > 0 && links.length === 0 ? null : links
}

function parseLink(entry: unknown): ImportedLink | null {
  if (!isRecord(entry) || typeof entry.url !== 'string') {
    return null
  }
  const url = normalizeUrl(entry.url)
  if (!url) {
    return null
  }

  const title =
    typeof entry.title === 'string' && entry.title.trim() ?
      entry.title.trim()
    : url
  const tags =
    Array.isArray(entry.tags) ?
      entry.tags.flatMap(tag => {
        const normalized = typeof tag === 'string' ? normalizeTag(tag) : null
        return normalized ? [normalized] : []
      })
    : []
  const createdAt =
    (
      typeof entry.createdAt === 'string' &&
      !Number.isNaN(Date.parse(entry.createdAt))
    ) ?
      new Date(entry.createdAt).toISOString()
    : undefined
  const imageUrl =
    typeof entry.imageUrl === 'string' && /^https?:\/\//i.test(entry.imageUrl) ?
      entry.imageUrl
    : undefined
  const collections =
    Array.isArray(entry.collections) ?
      entry.collections.flatMap((item): ExportedCollection[] => {
        if (
          !isRecord(item) ||
          typeof item.name !== 'string' ||
          !item.name.trim()
        ) {
          return []
        }
        return [
          {
            name: item.name.trim(),
            icon: typeof item.icon === 'string' ? item.icon : '',
            color: typeof item.color === 'string' ? item.color : '',
            ...(typeof item.group === 'string' && item.group.trim() ?
              { group: item.group.trim() }
            : {}),
          },
        ]
      })
    : []

  return {
    url,
    title,
    tags: [...new Set(tags)],
    ...(createdAt ? { createdAt } : {}),
    ...(imageUrl ? { imageUrl } : {}),
    ...(collections.length > 0 ? { collections } : {}),
  }
}

/** The collections an import needs to exist (see `importCollections`). */
export function collectionsToImport(
  entries: readonly ImportedLink[]
): CollectionSpec[] {
  return entries.flatMap(entry => entry.collections ?? [])
}

export type ImportPlan = {
  /** The links to add. */
  links: SavedLink[]
  /** Entries left out because a link with that URL is already saved (or earlier in the file). */
  skipped: number
}

/**
 * Turns imported entries into new links. A URL that's already saved, or repeated in the file, is
 * skipped. Entries without a date get `now`. `idFor` gives the collection id for a name.
 */
export function planImport(
  entries: readonly ImportedLink[],
  existing: readonly SavedLink[],
  idFor: (name: string) => string | undefined,
  now: Date = new Date()
): ImportPlan {
  const seen = new Set(existing.map(link => urlKey(link.url)))
  const links: SavedLink[] = []
  let skipped = 0

  entries.forEach((entry, index) => {
    const key = urlKey(entry.url)
    if (seen.has(key)) {
      skipped += 1
      return
    }
    seen.add(key)
    const collectionIds = [
      ...new Set(
        (entry.collections ?? []).flatMap(({ name }) => {
          const id = idFor(name)
          return id ? [id] : []
        })
      ),
    ]
    links.push({
      id: `${now.getTime().toString(36)}-${index.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      title: entry.title,
      url: entry.url,
      ...(entry.imageUrl ? { imageUrl: entry.imageUrl } : {}),
      ...(collectionIds.length > 0 ? { collectionIds } : {}),
      tags: entry.tags,
      createdAt: entry.createdAt ?? now.toISOString(),
    })
  })

  return { links, skipped }
}

/** Same link: compared by URL, ignoring the case of the scheme and host and a trailing slash. */
function urlKey(url: string): string {
  const normalized = normalizeUrl(url) ?? url
  return normalized
    .replace(/^([a-z][a-z\d+.-]*:\/\/[^/?#]+)/i, origin => origin.toLowerCase())
    .replace(/\/$/, '')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
