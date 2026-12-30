import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { createCollection, createGroup } from '../services/create-collection'
import {
  mergeCollections,
  type CollectionSpec,
} from '../services/merge-collections'
import { findByName } from '../services/names'
import {
  loadCollections,
  saveCollections,
  type StoredCollections,
} from '../services/collections-storage'
import type { Collection, CollectionGroup, NewCollection } from '../types'

type CollectionsContextValue = {
  collections: Collection[]
  groups: CollectionGroup[]
  /**
   * Saves a new collection and returns it. Rejects with `DuplicateCollectionNameError` if a
   * collection already has that name (see `nameKey`), or with the storage error.
   */
  addCollection: (draft: NewCollection) => Promise<Collection>
  /**
   * Replaces a collection's name, icon, color and group, keeping its id and date, and returns it.
   * Rejects with `DuplicateCollectionNameError` if another collection has that name, or with the
   * storage error.
   */
  updateCollection: (id: string, draft: NewCollection) => Promise<Collection>
  /**
   * Returns the group with that name (see `nameKey`), creating and saving it only if none exists.
   * Rejects if storage fails.
   */
  addGroup: (name: string) => Promise<CollectionGroup>
  /**
   * Removes these collections. Links still list them until told otherwise (links know their
   * collections; see `removeFromCollections` in the links feature). Rejects if storage fails.
   */
  deleteCollections: (ids: readonly string[]) => Promise<void>
  /**
   * Makes sure these collections exist (e.g. from an imported file), creating the missing ones
   * and their groups in one write (see `mergeCollections`). Resolves with the id for a name.
   * Rejects if storage fails.
   */
  importCollections: (
    specs: readonly CollectionSpec[]
  ) => Promise<(name: string) => string | undefined>
  /** Puts these collections in a group (undefined = no group). Rejects if storage fails. */
  moveToGroup: (
    ids: readonly string[],
    groupId: string | undefined
  ) => Promise<void>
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
  constructor(readonly existing: Collection) {
    super(`A collection named "${existing.name}" already exists.`)
    this.name = 'DuplicateCollectionNameError'
  }
}

export type CollectionsProviderProps = {
  children: ReactNode
  /** Collections and groups read from storage at startup (see `useStoredCollections`). */
  initialData: StoredCollections
}

/** Collections and their groups, shared by every screen and persisted with AsyncStorage. */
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

  // Store first: the lists only change once the data is safe.
  async function commit(next: StoredCollections) {
    await saveCollections(next)
    latest.current = next
    setData(next)
  }

  async function addCollection(draft: NewCollection) {
    const current = latest.current
    const existing = findByName(current.collections, draft.name)
    if (existing) {
      throw new DuplicateCollectionNameError(existing)
    }
    const collection = createCollection(draft)
    await commit({
      ...current,
      collections: [...current.collections, collection],
    })
    const callback = afterNextCreate.current
    afterNextCreate.current = null
    callback?.(collection)
    return collection
  }

  async function updateCollection(id: string, draft: NewCollection) {
    const current = latest.current
    const previous = current.collections.find(
      collection => collection.id === id
    )
    if (!previous) {
      throw new Error(`No collection with id ${id}.`)
    }
    const others = current.collections.filter(
      collection => collection.id !== id
    )
    const existing = findByName(others, draft.name)
    if (existing) {
      throw new DuplicateCollectionNameError(existing)
    }
    const { groupId: _previousGroup, ...unchanged } = previous
    const collection: Collection = {
      ...unchanged,
      name: draft.name,
      icon: draft.icon,
      color: draft.color,
      ...(draft.groupId === undefined ? {} : { groupId: draft.groupId }),
    }
    await commit({
      ...current,
      collections: current.collections.map(item =>
        item.id === id ? collection : item
      ),
    })
    return collection
  }

  async function addGroup(name: string) {
    const current = latest.current
    const existing = findByName(current.groups, name)
    if (existing) {
      return existing
    }
    const group = createGroup(name)
    await commit({ ...current, groups: [...current.groups, group] })
    return group
  }

  async function deleteCollections(ids: readonly string[]) {
    const removed = new Set(ids)
    const current = latest.current
    await commit({
      ...current,
      collections: current.collections.filter(c => !removed.has(c.id)),
    })
  }

  async function importCollections(specs: readonly CollectionSpec[]) {
    const current = latest.current
    const merged = mergeCollections(current, specs)
    if (merged.data !== current) {
      await commit(merged.data)
    }
    return merged.idFor
  }

  async function moveToGroup(
    ids: readonly string[],
    groupId: string | undefined
  ) {
    const moved = new Set(ids)
    const current = latest.current
    await commit({
      ...current,
      collections: current.collections.map(collection => {
        if (!moved.has(collection.id)) {
          return collection
        }
        const { groupId: _previous, ...rest } = collection
        return groupId === undefined ? rest : { ...rest, groupId }
      }),
    })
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
        importCollections,
        moveToGroup,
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

/** Reads the stored collections once. `null` until loaded: keep the splash screen up until then. */
export function useStoredCollections(): StoredCollections | null {
  const [data, setData] = useState<StoredCollections | null>(null)

  useEffect(() => {
    async function load() {
      setData(await loadCollections())
    }
    load()
  }, [])

  return data
}
