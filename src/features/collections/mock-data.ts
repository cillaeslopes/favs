import type { Collection, CollectionGroup } from './types';

/**
 * Sample collections and groups for tests (the app starts with none). Ids c1–c5 match the
 * collection ids used in links' tests.
 */
export const mockGroups: CollectionGroup[] = [{ id: 'g1', name: 'Weekend' }];

export const mockCollections: Collection[] = [
  {
    id: 'c1',
    name: 'Recipes to try',
    icon: 'restaurant',
    color: 'red',
    groupId: 'g1',
    createdAt: '2026-11-01T09:00:00Z',
  },
  {
    id: 'c2',
    name: 'Travel ideas',
    icon: 'flight',
    color: 'blue',
    groupId: 'g1',
    createdAt: '2026-11-02T09:00:00Z',
  },
  {
    id: 'c3',
    name: 'Reading list',
    icon: 'menu_book',
    color: 'green',
    createdAt: '2026-11-03T09:00:00Z',
  },
  {
    id: 'c4',
    name: 'Design inspiration',
    icon: 'palette',
    color: 'pink',
    createdAt: '2026-11-04T09:00:00Z',
  },
  {
    id: 'c5',
    name: 'Dev resources',
    icon: 'code',
    color: 'purple',
    createdAt: '2026-11-05T09:00:00Z',
  },
];
