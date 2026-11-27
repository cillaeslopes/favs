import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { createCollection, createGroup } from '../services/create-collection';
import { findByName } from '../services/names';
import {
  loadCollections,
  saveCollections,
  type StoredCollections,
} from '../services/collections-storage';
import type { Collection, CollectionGroup, NewCollection } from '../types';

type CollectionsContextValue = {
  collections: Collection[];
  groups: CollectionGroup[];
  /**
   * Saves a new collection and returns it. Rejects with `DuplicateCollectionNameError` if a
   * collection already has that name (see `nameKey`), or with the storage error.
   */
  addCollection: (draft: NewCollection) => Promise<Collection>;
  /**
   * Returns the group with that name (see `nameKey`), creating and saving it only if none exists.
   * Rejects if storage fails.
   */
  addGroup: (name: string) => Promise<CollectionGroup>;
  /**
   * Runs `callback` once, with the next collection created (e.g. on another screen), so the
   * screen that asked for it can use it. Replaces any earlier request.
   */
  whenNextCreated: (callback: (collection: Collection) => void) => void;
  /** Drops the pending `whenNextCreated` request (e.g. the user left without creating). */
  cancelWhenNextCreated: () => void;
};

const CollectionsContext = createContext<CollectionsContextValue | null>(null);

/** Collection names are unique: another collection already uses this one. */
export class DuplicateCollectionNameError extends Error {
  constructor(readonly existing: Collection) {
    super(`A collection named "${existing.name}" already exists.`);
    this.name = 'DuplicateCollectionNameError';
  }
}

export type CollectionsProviderProps = {
  children: ReactNode;
  /** Collections and groups read from storage at startup (see `useStoredCollections`). */
  initialData: StoredCollections;
};

/** Collections and their groups, shared by every screen and persisted with AsyncStorage. */
export function CollectionsProvider({ children, initialData }: CollectionsProviderProps) {
  const [data, setData] = useState(initialData);
  const afterNextCreate = useRef<((collection: Collection) => void) | null>(null);

  // Store first: the lists only change once the data is safe.
  async function commit(next: StoredCollections) {
    await saveCollections(next);
    setData(next);
  }

  async function addCollection(draft: NewCollection) {
    const existing = findByName(data.collections, draft.name);
    if (existing) throw new DuplicateCollectionNameError(existing);
    const collection = createCollection(draft);
    await commit({ ...data, collections: [...data.collections, collection] });
    const callback = afterNextCreate.current;
    afterNextCreate.current = null;
    callback?.(collection);
    return collection;
  }

  async function addGroup(name: string) {
    const existing = findByName(data.groups, name);
    if (existing) return existing;
    const group = createGroup(name);
    await commit({ ...data, groups: [...data.groups, group] });
    return group;
  }

  // Stable identities on purpose: the new-collection form cancels in an effect cleanup, which
  // must run on unmount only, not whenever this provider re-renders (e.g. after a new group).
  const whenNextCreated = useCallback((callback: (collection: Collection) => void) => {
    afterNextCreate.current = callback;
  }, []);

  const cancelWhenNextCreated = useCallback(() => {
    afterNextCreate.current = null;
  }, []);

  return (
    <CollectionsContext
      value={{ ...data, addCollection, addGroup, whenNextCreated, cancelWhenNextCreated }}>
      {children}
    </CollectionsContext>
  );
}

export function useCollections(): CollectionsContextValue {
  const context = use(CollectionsContext);
  if (!context) throw new Error('useCollections must be used inside <CollectionsProvider>.');
  return context;
}

/** The collection with this id, or undefined (e.g. a stale link). */
export function useCollection(id: string | undefined): Collection | undefined {
  return useCollections().collections.find((collection) => collection.id === id);
}

/** Reads the stored collections once. `null` until loaded: keep the splash screen up until then. */
export function useStoredCollections(): StoredCollections | null {
  const [data, setData] = useState<StoredCollections | null>(null);

  useEffect(() => {
    loadCollections().then(setData);
  }, []);

  return data;
}
