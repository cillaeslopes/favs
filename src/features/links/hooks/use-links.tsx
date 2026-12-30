import { createContext, use, useState, type ReactNode } from 'react'

import * as api from '../services/links-api'
import type { ImportResult } from '../services/links-api'
import type { ImportedLink } from '../services/links-transfer'
import { tagKey } from '../services/tags'
import type { NewLink, SavedLink } from '../types'

/** Every action saves to the API first and rejects if that fails, leaving the list as it was. */
type LinksContextValue = {
  links: SavedLink[]
  /** Saves a new link at the top of the list and returns it. */
  addLink: (draft: NewLink) => Promise<SavedLink>
  /** Replaces a link's url, title, image and color, keeping its place. */
  updateLink: (id: string, draft: NewLink) => Promise<SavedLink>
  /** Replaces the collections one link belongs to. */
  setLinkCollections: (
    id: string,
    collectionIds: readonly string[]
  ) => Promise<void>
  /** Adds several links to collections, keeping the ones they're already in. */
  addToCollections: (
    ids: readonly string[],
    collectionIds: readonly string[]
  ) => Promise<void>
  deleteLink: (id: string) => Promise<void>
  /** Deletes several links in one request. */
  deleteLinks: (ids: readonly string[]) => Promise<void>
  /**
   * Adds the links of an import file, with their collections: reload those afterwards (see
   * `reloadCollections`). Links whose URL is already saved are skipped.
   */
  importLinks: (entries: readonly ImportedLink[]) => Promise<ImportResult>
  /** Removes these tags (case ignored, see `tagKey`) from every link. */
  deleteTags: (tags: readonly string[]) => Promise<void>
  /**
   * Takes every link out of these collections, which were just deleted. Only in the app: the API
   * does it when it deletes them.
   */
  removeFromCollections: (collectionIds: readonly string[]) => void
}

const LinksContext = createContext<LinksContextValue | null>(null)

export type LinksProviderProps = {
  children: ReactNode
  /** The account's links, already loaded from the API. */
  initialLinks: SavedLink[]
}

/** The account's links, shared by every screen and saved in favs-api. */
export function LinksProvider({ children, initialLinks }: LinksProviderProps) {
  const [links, setLinks] = useState(initialLinks)

  // The list may change while a request runs, so every update starts from the current one.
  function replaceLink(link: SavedLink) {
    setLinks(current =>
      current.map(item => (item.id === link.id ? link : item))
    )
  }

  async function addLink(draft: NewLink) {
    const link = await api.createLink(draft)
    setLinks(current => [link, ...current])
    return link
  }

  async function updateLink(id: string, draft: NewLink) {
    const link = await api.updateLink(id, draft)
    replaceLink(link)
    return link
  }

  async function setLinkCollections(
    id: string,
    collectionIds: readonly string[]
  ) {
    replaceLink(await api.setLinkCollections(id, collectionIds))
  }

  async function addToCollections(
    ids: readonly string[],
    collectionIds: readonly string[]
  ) {
    if (ids.length === 0 || collectionIds.length === 0) {
      return
    }
    await api.addLinksToCollections(ids, collectionIds)
    const targets = new Set(ids)
    setLinks(current =>
      current.map(link =>
        targets.has(link.id) ?
          withCollections(link, [
            ...new Set([...(link.collectionIds ?? []), ...collectionIds]),
          ])
        : link
      )
    )
  }

  async function deleteLinks(ids: readonly string[]) {
    await api.deleteLinks(ids)
    const deleted = new Set(ids)
    setLinks(current => current.filter(link => !deleted.has(link.id)))
  }

  async function importLinks(entries: readonly ImportedLink[]) {
    const result = await api.importLinks(entries)
    setLinks(await api.fetchLinks())
    return result
  }

  async function deleteTags(tags: readonly string[]) {
    await api.deleteTags(tags)
    const deleted = new Set(tags.map(tagKey))
    setLinks(current =>
      current.map(link =>
        link.tags.some(tag => deleted.has(tagKey(tag))) ?
          { ...link, tags: link.tags.filter(tag => !deleted.has(tagKey(tag))) }
        : link
      )
    )
  }

  function removeFromCollections(collectionIds: readonly string[]) {
    const deleted = new Set(collectionIds)
    setLinks(current =>
      current.map(link =>
        link.collectionIds?.some(id => deleted.has(id)) ?
          withCollections(
            link,
            link.collectionIds.filter(id => !deleted.has(id))
          )
        : link
      )
    )
  }

  return (
    <LinksContext
      value={{
        links,
        addLink,
        updateLink,
        setLinkCollections,
        addToCollections,
        deleteLink: id => deleteLinks([id]),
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

/** The link in these collections. No collections = no field. */
function withCollections(
  link: SavedLink,
  collectionIds: readonly string[]
): SavedLink {
  const { collectionIds: _previous, ...rest } = link
  return collectionIds.length > 0 ?
      { ...rest, collectionIds: [...collectionIds] }
    : rest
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
