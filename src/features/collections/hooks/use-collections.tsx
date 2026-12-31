import {
  createContext,
  use,
  useCallback,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { ApiError } from '@/lib/api'

import * as api from '../services/collections-api'
import type { CollectionsData } from '../services/collections-storage'
import { findByName } from '../services/names'
import type { Collection, CollectionGroup, NewCollection } from '../types'

/** Every action saves to the API first and rejects if that fails, leaving the data as it was. */
type CollectionsContextValue = {
  collections: Collection[]
  groups: CollectionGroup[]
  /**
   * Saves a new collection and returns it. Rejects with `DuplicateCollectionNameError` if a
   * collection already has that name (see `nameKey`).
   */
  addCollection: (draft: NewCollection) => Promise<Collection>
  /**
   * Replaces a collection's name, icon, color and group, keeping its id and date, and returns it.
   * Rejects with `DuplicateCollectionNameError` if another collection has that name.
   */
  updateCollection: (id: string, draft: NewCollection) => Promise<Collection>
  /**
   * Returns the group with that name (see `nameKey`), creating and saving it only if none exists.
   */
  addGroup: (name: string) => Promise<CollectionGroup>
  /**
   * Removes these collections. Links still list them until told otherwise (links know their
   * collections; see `removeFromCollections` in the links feature).
   */
  deleteCollections: (ids: readonly string[]) => Promise<void>
  /** Puts these collections in a group (undefined = no group). */
  moveToGroup: (
    ids: readonly string[],
    groupId: string | undefined
  ) => Promise<void>
  /** Shows what a copy of someone else's share just created. Only in the app: the API has it. */
  addCopiedCollections: (
    collections: readonly Collection[],
    group?: CollectionGroup
  ) => void
  /**
   * Runs `callback` once, with the next collection created (e.g. on another screen), so the
   * screen that asked for it can use it. Replaces any earlier request.
   */
  whenNextCreated: (callback: (collection: Collection) => void) => void
  /** Drops the pending `whenNextCreated` request (e.g. the user left without creating). */
  cancelWhenNextCreated: () => void
}

const CollectionsContext = createContext<CollectionsContextValue | null>(null)

/** Collection names are unique: another collection already uses this one. */
export class DuplicateCollectionNameError extends Error {
  constructor(name: string) {
    super(`A collection named "${name}" already exists.`)
    this.name = 'DuplicateCollectionNameError'
  }
}

export type CollectionsProviderProps = {
  children: ReactNode
  /** The account's collections and groups, already loaded from the API. */
  initialData: CollectionsData
}

/** The account's collections and groups, shared by every screen and saved in favs-api. */
export function CollectionsProvider({
  children,
  initialData,
}: CollectionsProviderProps) {
  const [data, setData] = useState(initialData)
  // The latest data, also for actions that follow each other before a re-render (e.g. creating a
  // group, then moving collections into it from the same callback).
  const latest = useRef(initialData)
  const afterNextCreate = useRef<((collection: Collection) => void) | null>(
    null
  )

  // The data may change while a request runs, so every update starts from the latest.
  function update(change: (current: CollectionsData) => CollectionsData) {
    latest.current = change(latest.current)
    setData(latest.current)
  }

  async function addCollection(draft: NewCollection) {
    if (findByName(latest.current.collections, draft.name)) {
      throw new DuplicateCollectionNameError(draft.name)
    }
    const collection = await rejectTakenName(
      draft.name,
      api.createCollection(draft)
    )
    update(current => ({
      ...current,
      collections: [...current.collections, collection],
    }))
    const callback = afterNextCreate.current
    afterNextCreate.current = null
    callback?.(collection)
    return collection
  }

  async function updateCollection(id: string, draft: NewCollection) {
    const others = latest.current.collections.filter(item => item.id !== id)
    if (findByName(others, draft.name)) {
      throw new DuplicateCollectionNameError(draft.name)
    }
    const collection = await rejectTakenName(
      draft.name,
      api.updateCollection(id, draft)
    )
    update(current => ({
      ...current,
      collections: current.collections.map(item =>
        item.id === id ? collection : item
      ),
    }))
    return collection
  }

  async function addGroup(name: string) {
    const existing = findByName(latest.current.groups, name)
    if (existing) {
      return existing
    }
    const group = await api.findOrCreateGroup(name)
    update(current => ({
      ...current,
      groups: [...current.groups.filter(({ id }) => id !== group.id), group],
    }))
    return group
  }

  async function deleteCollections(ids: readonly string[]) {
    await api.deleteCollections(ids)
    const deleted = new Set(ids)
    update(current => ({
      ...current,
      collections: current.collections.filter(({ id }) => !deleted.has(id)),
    }))
  }

  async function moveToGroup(
    ids: readonly string[],
    groupId: string | undefined
  ) {
    await api.moveCollections(ids, groupId)
    const moved = new Set(ids)
    update(current => ({
      ...current,
      collections: current.collections.map(collection => {
        if (!moved.has(collection.id)) {
          return collection
        }
        const { groupId: _previous, ...rest } = collection
        return groupId === undefined ? rest : { ...rest, groupId }
      }),
    }))
  }

  function addCopiedCollections(
    collections: readonly Collection[],
    group?: CollectionGroup
  ) {
    update(current => ({
      collections: [...current.collections, ...collections],
      groups: group ? [...current.groups, group] : current.groups,
    }))
  }

  // Stable identities on purpose: the new-collection form cancels in an effect cleanup, which
  // must run on unmount only, not whenever this provider re-renders (e.g. after a new group).
  const whenNextCreated = useCallback(
    (callback: (collection: Collection) => void) => {
      afterNextCreate.current = callback
    },
    []
  )

  const cancelWhenNextCreated = useCallback(() => {
    afterNextCreate.current = null
  }, [])

  return (
    <CollectionsContext
      value={{
        ...data,
        addCollection,
        updateCollection,
        addGroup,
        deleteCollections,
        moveToGroup,
        addCopiedCollections,
        whenNextCreated,
        cancelWhenNextCreated,
      }}
    >
      {children}
    </CollectionsContext>
  )
}

export function useCollections(): CollectionsContextValue {
  const context = use(CollectionsContext)
  if (!context) {
    throw new Error('useCollections must be used inside <CollectionsProvider>.')
  }
  return context
}

/** The collection with this id, or undefined (e.g. a stale link). */
export function useCollection(id: string | undefined): Collection | undefined {
  return useCollections().collections.find(collection => collection.id === id)
}

/** The group with this id, or undefined (e.g. a stale link). */
export function useGroup(id: string | undefined): CollectionGroup | undefined {
  return useCollections().groups.find(group => group.id === id)
}

/** The app may not know yet about a collection created on another phone: the API does. */
async function rejectTakenName<T>(
  name: string,
  request: Promise<T>
): Promise<T> {
  try {
    return await request
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      throw new DuplicateCollectionNameError(name)
    }
    throw error
  }
}
