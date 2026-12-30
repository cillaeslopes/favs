import { apiRequest } from '@/lib/api'
import { toPlaceholderColor } from '@/theme'

import type { NewLink, SavedLink } from '../types'
import type { ImportedLink } from './links-transfer'

/** The API's limit. */
export const TITLE_MAX_LENGTH = 1000
/** Entries sent per request when importing, to stay well under the API's size limit. */
const IMPORT_BATCH = 1000

/** A link as the API returns it. */
export type ApiLink = {
  id: string
  url: string
  title: string
  imageUrl?: string
  placeholderColor?: string
  collectionIds: string[]
  tags: string[]
  createdAt: string
}

function toSavedLink(link: ApiLink): SavedLink {
  const color = toPlaceholderColor(link.placeholderColor)
  return {
    id: link.id,
    title: link.title,
    url: link.url,
    ...(link.imageUrl ? { imageUrl: link.imageUrl } : {}),
    ...(color ? { placeholderColor: color } : {}),
    ...(link.collectionIds.length > 0 ?
      { collectionIds: link.collectionIds }
    : {}),
    tags: link.tags,
    createdAt: link.createdAt,
  }
}

/** Every link of the account, newest first. */
export async function fetchLinks(): Promise<SavedLink[]> {
  const links = await apiRequest<ApiLink[]>('GET', '/links')
  return links.map(toSavedLink)
}

export async function createLink(draft: NewLink): Promise<SavedLink> {
  const link = await apiRequest<ApiLink>('POST', '/links', toBody(draft))
  return toSavedLink(link)
}

/** Collections and tags left out of `draft` stay as they are; a missing image is removed. */
export async function updateLink(
  id: string,
  draft: NewLink
): Promise<SavedLink> {
  const link = await apiRequest<ApiLink>('PATCH', `/links/${id}`, toBody(draft))
  return toSavedLink(link)
}

export async function setLinkCollections(
  id: string,
  collectionIds: readonly string[]
): Promise<SavedLink> {
  const link = await apiRequest<ApiLink>('PATCH', `/links/${id}`, {
    collectionIds,
  })
  return toSavedLink(link)
}

export async function addLinksToCollections(
  ids: readonly string[],
  collectionIds: readonly string[]
): Promise<void> {
  await apiRequest('POST', '/links/add-to-collections', { ids, collectionIds })
}

export async function deleteLinks(ids: readonly string[]): Promise<void> {
  await apiRequest('POST', '/links/delete', { ids })
}

/** Takes these tags off every link, in any case. */
export async function deleteTags(tags: readonly string[]): Promise<void> {
  await apiRequest('POST', '/tags/delete', { tags })
}

export type ImportResult = {
  imported: number
  /** Entries whose URL was already saved, or repeated in the file. */
  skipped: number
}

/** Adds these links, creating the collections and groups they need. */
export async function importLinks(
  entries: readonly ImportedLink[]
): Promise<ImportResult> {
  const total: ImportResult = { imported: 0, skipped: 0 }
  for (let start = 0; start < entries.length; start += IMPORT_BATCH) {
    const result = await apiRequest<ImportResult>(
      'POST',
      '/links/import',
      entries.slice(start, start + IMPORT_BATCH)
    )
    total.imported += result.imported
    total.skipped += result.skipped
  }
  return total
}

function toBody({ title, imageUrl, ...draft }: NewLink) {
  return {
    ...draft,
    title: title.slice(0, TITLE_MAX_LENGTH),
    imageUrl: imageUrl ?? null,
  }
}
