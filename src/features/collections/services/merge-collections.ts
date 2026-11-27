import { isCollectionColor, type CollectionColor } from '@/theme';

import { DEFAULT_COLLECTION_ICON, isCollectionIcon } from '../icons';
import type { Collection, CollectionGroup } from '../types';
import type { StoredCollections } from './collections-storage';
import { createCollection, createGroup } from './create-collection';
import { findByName, nameKey } from './names';

const DEFAULT_COLOR: CollectionColor = 'purple';

/** A collection described by name, e.g. in an imported file. Unknown icons and colors are fine. */
export type CollectionSpec = {
  name: string;
  icon?: string;
  color?: string;
  /** Name of its group, if any. */
  group?: string;
};

export type MergedCollections = {
  /** The collections and groups with the missing ones added (same object if nothing was). */
  data: StoredCollections;
  /** The collection id for each spec's name (see `nameKey`). */
  idFor: (name: string) => string | undefined;
};

/**
 * Makes sure a collection exists for every spec: one with the same name (see `nameKey`) is
 * reused as it is; a missing one is created with the spec's icon, color and group (unknown icons
 * and colors fall back to the defaults; the group is found by name or created). Blank names are
 * ignored. `now` is injectable for tests.
 */
export function mergeCollections(
  current: StoredCollections,
  specs: readonly CollectionSpec[],
  now: Date = new Date(),
): MergedCollections {
  const collections: Collection[] = [...current.collections];
  const groups: CollectionGroup[] = [...current.groups];
  let changed = false;

  for (const spec of specs) {
    const name = spec.name.trim().replace(/\s+/g, ' ');
    if (!name || findByName(collections, name)) continue;

    let groupId: string | undefined;
    const groupName = spec.group?.trim().replace(/\s+/g, ' ');
    if (groupName) {
      let group = findByName(groups, groupName);
      if (!group) {
        group = createGroup(groupName, now);
        groups.push(group);
      }
      groupId = group.id;
    }

    collections.push(
      createCollection(
        {
          name,
          icon: isCollectionIcon(spec.icon) ? spec.icon : DEFAULT_COLLECTION_ICON,
          color: isCollectionColor(spec.color) ? spec.color : DEFAULT_COLOR,
          groupId,
        },
        now,
      ),
    );
    changed = true;
  }

  const ids = new Map(collections.map((collection) => [nameKey(collection.name), collection.id]));
  return {
    data: changed ? { collections, groups } : current,
    idFor: (name) => ids.get(nameKey(name)),
  };
}
