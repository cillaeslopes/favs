import type { Collection, CollectionGroup } from '../types';

export type CollectionSection = {
  /** Stable key for lists. */
  key: string;
  /** The section's group; undefined for collections without one. */
  group?: CollectionGroup;
  collections: Collection[];
};

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

/**
 * Collections grouped for display: one section per group that has collections (groups A→Z),
 * then the collections without a group. Collections are A→Z inside each section.
 */
export function groupCollections(
  collections: readonly Collection[],
  groups: readonly CollectionGroup[],
): CollectionSection[] {
  const known = new Set(groups.map((group) => group.id));
  const grouped = [...groups].sort(byName).map((group) => ({
    key: `group-${group.id}`,
    group,
    collections: collections.filter((c) => c.groupId === group.id).sort(byName),
  }));
  const ungrouped = collections
    .filter((c) => c.groupId === undefined || !known.has(c.groupId))
    .sort(byName);

  return [
    ...grouped.filter((section) => section.collections.length > 0),
    ...(ungrouped.length > 0 ? [{ key: 'ungrouped', collections: ungrouped }] : []),
  ];
}
