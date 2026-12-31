import { apiRequest } from '@/lib/api'
import { toPlaceholderColor } from '@/theme'

import type { NewLink, SavedLink } from '../types'

/** The API's limit. */
export const TITLE_MAX_LENGTH = 1000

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

export function toSavedLink(link: ApiLink): SavedLink {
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

function toBody({ title, imageUrl, ...draft }: NewLink) {
  return {
    ...draft,
    title: title.slice(0, TITLE_MAX_LENGTH),
    imageUrl: imageUrl ?? null,
  }
}
