import AsyncStorage from '@react-native-async-storage/async-storage'
import { Directory, Paths } from 'expo-file-system'

import {
  clearLocalCollections,
  loadLocalCollections,
} from '@/features/collections'
import {
  clearLocalLinks,
  loadLocalLinks,
  placeholderColorOf,
  tagKey,
  TITLE_MAX_LENGTH,
  urlKey,
  type ApiLink,
  type SavedLink,
} from '@/features/links'
import { apiRequest } from '@/lib/api'

import { accountId } from './account-id'

/** Items the API refused, kept on the phone so they aren't lost. */
export const NOT_UPLOADED_STORAGE_KEY = 'favs.notUploaded'

/** Links sent per request, to stay well under the API's size limit. */
const LINK_BATCH = 1000
/** The API's limits. */
const NAME_MAX_LENGTH = 100
const MAX_TAGS = 100

type SyncResponse = {
  links: ApiLink[]
  /** Sent ids of collections and groups whose name already existed → the existing one's id. */
  replacedIds: Record<string, string>
  rejected: { id: string }[]
}

type LinkChange = { id: string; tags: string[]; collectionIds: string[] }

/**
 * Moves what an older version saved on this phone to the user's account, then clears it from the
 * phone. Does nothing when there's nothing saved. `onStart` runs only if there is.
 *
 * Nothing is cleared until the API has confirmed everything, and sending it all again has the same
 * result: if this rejects, just call it again. Collections and groups join the account's ones with
 * the same name, and links the ones with the same URL. Photos stored on the phone don't go: those
 * links show a star. Resolves with how many items the API refused (see `NOT_UPLOADED_STORAGE_KEY`).
 */
export async function uploadLocalData(
  uid: string,
  onStart: () => void = () => {}
): Promise<number> {
  const [links, { collections, groups }] = await Promise.all([
    loadLocalLinks(),
    loadLocalCollections(),
  ])
  const hasCollections = collections.length > 0 || groups.length > 0
  if (links.length === 0 && !hasCollections) {
    return 0
  }
  onStart()

  const groupId = (id: string) => accountId(uid, 'group', id)
  const collectionId = (id: string) => accountId(uid, 'collection', id)
  const linkId = (id: string) => accountId(uid, 'link', id)

  // Collections first: the answer says which ones already existed, for the links to use.
  const first = await apiRequest<SyncResponse>('POST', '/sync', {
    groups: {
      created: groups.map(({ id, name }) => ({
        id: groupId(id),
        name: name.slice(0, NAME_MAX_LENGTH),
      })),
    },
    collections: {
      created: collections.map(collection => ({
        id: collectionId(collection.id),
        name: collection.name.slice(0, NAME_MAX_LENGTH),
        icon: collection.icon,
        color: collection.color,
        ...(collection.groupId ? { groupId: groupId(collection.groupId) } : {}),
        createdAt: toDate(collection.createdAt),
      })),
    },
  })
  const refused = new Set(first.rejected.map(({ id }) => id))

  const collectionIdsOf = (link: SavedLink) =>
    (link.collectionIds ?? []).map(id => {
      const sent = collectionId(id)
      return first.replacedIds[sent] ?? sent
    })
  const { created, changed } = planLinks(
    links,
    first.links,
    linkId,
    collectionIdsOf
  )
  const items = [
    ...created.map(link => ({ created: [link] })),
    ...changed.map(link => ({ changed: [link] })),
  ]
  for (let start = 0; start < items.length; start += LINK_BATCH) {
    const batch = items.slice(start, start + LINK_BATCH)
    const { rejected } = await apiRequest<SyncResponse>('POST', '/sync', {
      links: {
        created: batch.flatMap(item => ('created' in item ? item.created : [])),
        changed: batch.flatMap(item => ('changed' in item ? item.changed : [])),
      },
    })
    for (const { id } of rejected) {
      refused.add(id)
    }
  }

  if (refused.size > 0) {
    await AsyncStorage.setItem(
      NOT_UPLOADED_STORAGE_KEY,
      JSON.stringify({
        groups: groups.filter(({ id }) => refused.has(groupId(id))),
        collections: collections.filter(({ id }) =>
          refused.has(collectionId(id))
        ),
        links: links.filter(({ id }) => refused.has(linkId(id))),
      })
    )
  }
  // Only what was read: data this version can't read stays where it is.
  if (hasCollections) {
    await clearLocalCollections()
  }
  if (links.length > 0) {
    await clearLocalLinks()
    deleteStoredImages()
  }
  return refused.size
}

/**
 * Which links to create, and which of the account's ones to update because a link here has the same
 * URL: those keep their title and image, and get the tags and collections of both.
 */
function planLinks(
  links: readonly SavedLink[],
  accountLinks: readonly ApiLink[],
  linkId: (id: string) => string,
  collectionIdsOf: (link: SavedLink) => string[]
) {
  // Links from an earlier try are sent again as they are, not matched with themselves.
  const sentIds = new Set(links.map(({ id }) => linkId(id)))
  const byUrl = new Map(
    accountLinks
      .filter(({ id }) => !sentIds.has(id))
      .map(link => [urlKey(link.url), link])
  )
  const changed = new Map<string, LinkChange>()
  const created = links.flatMap(link => {
    const match = byUrl.get(urlKey(link.url))
    if (match) {
      const { tags, collectionIds } = changed.get(match.id) ?? match
      const known = new Set(tags.map(tagKey))
      changed.set(match.id, {
        id: match.id,
        tags: [
          ...tags,
          ...link.tags.filter(tag => !known.has(tagKey(tag))),
        ].slice(0, MAX_TAGS),
        collectionIds: [
          ...new Set([...collectionIds, ...collectionIdsOf(link)]),
        ],
      })
      return []
    }
    return [
      {
        id: linkId(link.id),
        url: link.url,
        title: link.title.trim().slice(0, TITLE_MAX_LENGTH) || link.url,
        ...(link.imageUrl && /^https?:\/\//i.test(link.imageUrl) ?
          { imageUrl: link.imageUrl }
        : {}),
        // Older links' colors come from the id, which changes: keep the one the user knows.
        placeholderColor: placeholderColorOf(link),
        collectionIds: collectionIdsOf(link),
        tags: link.tags.slice(0, MAX_TAGS),
        createdAt: toDate(link.createdAt),
      },
    ]
  })
  return { created, changed: [...changed.values()] }
}

/** An ISO date, or now if the saved one can't be read. */
function toDate(value: string): string {
  const date = new Date(value)
  return (Number.isNaN(date.getTime()) ? new Date() : date).toISOString()
}

/** Photos older versions kept for links. Leftover files do no harm, so this never fails. */
function deleteStoredImages(): void {
  try {
    const directory = new Directory(Paths.document, 'link-images')
    if (directory.exists) {
      directory.delete()
    }
  } catch {
    // They just stay on the phone.
  }
}
