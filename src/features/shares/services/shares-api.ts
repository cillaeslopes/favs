import {
  toCollection,
  type ApiCollection,
  type CollectionGroup,
} from '@/features/collections'
import { toSavedLink, type ApiLink } from '@/features/links'
import { apiRequest } from '@/lib/api'

import type {
  CopiedShare,
  MyShare,
  SavedShare,
  SharedContent,
  SharesData,
  ShareTarget,
  ShareType,
} from '../types'

type ApiSavedShare = {
  token: string
  type: ShareType
  name: string
  /** Groups have neither. */
  icon?: string
  color?: string
  linkCount: number
  savedAt: string
}

const path = (token: string) => `/shares/${encodeURIComponent(token)}`

function toSavedShare(share: ApiSavedShare): SavedShare {
  return {
    token: share.token,
    type: share.type,
    linkCount: share.linkCount,
    preview: toCollection({
      id: share.token,
      name: share.name,
      icon: share.icon ?? 'folders',
      color: share.color ?? 'purple',
      createdAt: share.savedAt,
    }),
  }
}

export async function fetchShares(): Promise<SharesData> {
  const { mine, saved } = await apiRequest<{
    mine: MyShare[]
    saved: ApiSavedShare[]
  }>('GET', '/shares')
  return { mine, saved: saved.map(toSavedShare) }
}

/** Sharing again what's already shared returns the same link. */
export function createShare({ type, id }: ShareTarget): Promise<MyShare> {
  return apiRequest<MyShare>('POST', '/shares', { type, targetId: id })
}

export async function deleteShare(token: string): Promise<void> {
  await apiRequest('DELETE', path(token))
}

/** Rejects with a 404 `ApiError` when the link isn't shared (anymore). */
export async function fetchSharedContent(
  token: string
): Promise<SharedContent> {
  const content = await apiRequest<
    Omit<SharedContent, 'collections' | 'links'> & {
      collections: ApiCollection[]
      links: ApiLink[]
    }
  >('GET', path(token))
  return {
    ...content,
    collections: content.collections.map(toCollection),
    links: content.links.map(toSavedLink),
  }
}

export async function saveShare(token: string): Promise<SavedShare> {
  return toSavedShare(
    await apiRequest<ApiSavedShare>('POST', `${path(token)}/save`)
  )
}

export async function unsaveShare(token: string): Promise<void> {
  await apiRequest('DELETE', `${path(token)}/save`)
}

export async function copyShare(token: string): Promise<CopiedShare> {
  const copy = await apiRequest<{
    group?: CollectionGroup
    collections: ApiCollection[]
    links: ApiLink[]
  }>('POST', `${path(token)}/copy`)
  return {
    ...copy,
    collections: copy.collections.map(toCollection),
    links: copy.links.map(toSavedLink),
  }
}
