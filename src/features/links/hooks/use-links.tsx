import { createContext, use, useEffect, useState, type ReactNode } from 'react'

import { createLink } from '../services/create-link'
import { deleteStoredImage } from '../services/link-image'
import { loadLinks, saveLinks } from '../services/links-storage'
import { tagKey } from '../services/tags'
import type { NewLink, SavedLink } from '../types'

type LinksContextValue = {
  links: SavedLink[]
  /** Saves a new link at the top of the list and returns it. Rejects if storage fails. */
  addLink: (draft: NewLink) => Promise<SavedLink>
  /** Replaces a link's url, title, image and color, keeping its place. Rejects if storage fails. */
  updateLink: (id: string, draft: NewLink) => Promise<SavedLink>
  /** Replaces the collections one link belongs to. Rejects if storage fails. */
  setLinkCollections: (
    id: string,
    collectionIds: readonly string[]
  ) => Promise<void>
  /** Adds several links to collections, keeping the ones they're already in. Rejects on failure. */
  addToCollections: (
    ids: readonly string[],
    collectionIds: readonly string[]
  ) => Promise<void>
  /** Removes a link and its stored image. Rejects if storage fails. */
  deleteLink: (id: string) => Promise<void>
  /** Removes several links (and their stored images) in one write. Rejects if storage fails. */
  deleteLinks: (ids: readonly string[]) => Promise<void>
  /** Adds already-built links (e.g. imported ones) in one write. Rejects if storage fails. */
  importLinks: (newLinks: readonly SavedLink[]) => Promise<void>
  /** Removes these tags (case ignored, see `tagKey`) from every link, in one write. */
  deleteTags: (tags: readonly string[]) => Promise<void>
  /** Takes every link out of these collections (e.g. they were deleted), in one write. */
  removeFromCollections: (collectionIds: readonly string[]) => Promise<void>
}

const LinksContext = createContext<LinksContextValue | null>(null)

export type LinksProviderProps = {
  children: ReactNode
  /** Links read from storage at startup (see `useStoredLinks`). */
  initialLinks: SavedLink[]
}

/** Saved links shared by every screen, persisted with AsyncStorage. */
export function LinksProvider({ children, initialLinks }: LinksProviderProps) {
  const [links, setLinks] = useState(initialLinks)

  async function addLink(draft: NewLink) {
    const link = createLink(draft)
    const next = [link, ...links]
    // Store first: the list only changes once the link is safe.
    await saveLinks(next)
    setLinks(next)
    return link
  }

  async function updateLink(id: string, draft: NewLink) {
    const previous = findLink(links, id)
    const { imageUrl: _previousImage, ...unchanged } = previous
    const link = withCollections(
      {
        ...unchanged,
        url: draft.url,
        title: draft.title,
        placeholderColor: draft.placeholderColor,
        tags: draft.tags ?? previous.tags,
        ...(draft.imageUrl ? { imageUrl: draft.imageUrl } : {}),
      },
      draft.collectionIds ?? previous.collectionIds ?? []
    )
    const next = links.map(item => (item.id === id ? link : item))
    await saveLinks(next)
    setLinks(next)
    // The replaced image's file (if the app stored one) is no longer used.
    if (previous.imageUrl !== link.imageUrl) {
      deleteStoredImage(previous.imageUrl)
    }
    return link
  }

  async function setLinkCollections(
    id: string,
    collectionIds: readonly string[]
  ) {
    findLink(links, id)
    const next = links.map(link =>
      link.id === id ? withCollections(link, collectionIds) : link
    )
    await saveLinks(next)
    setLinks(next)
  }

  async function addToCollections(
    ids: readonly string[],
    collectionIds: readonly string[]
  ) {
    const targets = new Set(ids)
    const next = links.map(link =>
      targets.has(link.id) ?
        withCollections(link, [
          ...new Set([...(link.collectionIds ?? []), ...collectionIds]),
        ])
      : link
    )
    await saveLinks(next)
    setLinks(next)
  }

  async function deleteLink(id: string) {
    findLink(links, id)
    await deleteLinks([id])
  }

  // One write for the whole batch: deleting one by one would compute each list from the same
  // render's snapshot, so later writes would bring earlier deletions back.
  async function deleteLinks(ids: readonly string[]) {
    const removed = new Set(ids)
    const deleted = links.filter(link => removed.has(link.id))
    const next = links.filter(link => !removed.has(link.id))
    await saveLinks(next)
    setLinks(next)
    for (const link of deleted) {
      deleteStoredImage(link.imageUrl)
    }
  }

  async function importLinks(newLinks: readonly SavedLink[]) {
    if (newLinks.length === 0) {
      return
    }
    const next = [...newLinks, ...links]
    await saveLinks(next)
    setLinks(next)
  }

  async function deleteTags(tags: readonly string[]) {
    const removed = new Set(tags.map(tagKey))
    const next = links.map(link =>
      link.tags.some(tag => removed.has(tagKey(tag))) ?
        { ...link, tags: link.tags.filter(tag => !removed.has(tagKey(tag))) }
      : link
    )
    await saveLinks(next)
    setLinks(next)
  }

  async function removeFromCollections(collectionIds: readonly string[]) {
    const removed = new Set(collectionIds)
    const next = links.map(link =>
      link.collectionIds?.some(id => removed.has(id)) ?
        withCollections(
          link,
          link.collectionIds.filter(id => !removed.has(id))
        )
      : link
    )
    await saveLinks(next)
    setLinks(next)
  }

  return (
    <LinksContext
      value={{
        links,
        addLink,
        updateLink,
        setLinkCollections,
        addToCollections,
        deleteLink,
        deleteLinks,
        importLinks,
        deleteTags,
        removeFromCollections,
      }}
    >
      {children}
    </LinksContext>
  )
}

/** The link in these collections. No collections = no field, like links saved before them. */
function withCollections(
  link: SavedLink,
  collectionIds: readonly string[]
): SavedLink {
  const { collectionIds: _previous, ...rest } = link
  return collectionIds.length > 0 ?
      { ...rest, collectionIds: [...collectionIds] }
    : rest
}

function findLink(links: SavedLink[], id: string): SavedLink {
  const link = links.find(item => item.id === id)
  if (!link) {
    throw new Error(`No saved link with id ${id}.`)
  }
  return link
}

/** The saved link with this id, or undefined (e.g. it was deleted). */
export function useLink(id: string | undefined): SavedLink | undefined {
  return useLinks().links.find(link => link.id === id)
}

export function useLinks(): LinksContextValue {
  const context = use(LinksContext)
  if (!context) {
    throw new Error('useLinks must be used inside <LinksProvider>.')
  }
  return context
}

/** Reads the saved links once. `null` until they're loaded: keep the splash screen up until then. */
export function useStoredLinks(): SavedLink[] | null {
  const [links, setLinks] = useState<SavedLink[] | null>(null)

  useEffect(() => {
    async function load() {
      setLinks(await loadLinks())
    }
    load()
  }, [])

  return links
}
