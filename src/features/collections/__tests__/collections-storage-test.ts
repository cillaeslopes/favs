import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  COLLECTIONS_STORAGE_KEY,
  loadCollections,
  saveCollections,
} from '../services/collections-storage';
import type { Collection, CollectionGroup } from '../types';

const group: CollectionGroup = { id: 'g1', name: 'Weekend' };
const collection: Collection = {
  id: 'c1',
  name: 'Recipes to try',
  icon: 'restaurant',
  color: 'red',
  groupId: 'g1',
  createdAt: '2026-11-01T09:00:00Z',
};

async function store(value: unknown) {
  await AsyncStorage.setItem(COLLECTIONS_STORAGE_KEY, JSON.stringify(value));
}

describe('collections storage', () => {
  beforeEach(() => AsyncStorage.clear());
  afterEach(() => jest.restoreAllMocks());

  it('round-trips collections and groups', async () => {
    await saveCollections({ collections: [collection], groups: [group] });

    expect(await loadCollections()).toEqual({ collections: [collection], groups: [group] });
  });

  it('is empty when nothing was saved, the data is unknown or storage fails', async () => {
    expect(await loadCollections()).toEqual({ collections: [], groups: [] });

    await AsyncStorage.setItem(COLLECTIONS_STORAGE_KEY, '{not json');
    expect(await loadCollections()).toEqual({ collections: [], groups: [] });

    await store({ version: 99, collections: [collection], groups: [] });
    expect(await loadCollections()).toEqual({ collections: [], groups: [] });

    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    expect(await loadCollections()).toEqual({ collections: [], groups: [] });
  });

  it('repairs what it can and skips what it cannot', async () => {
    await store({
      version: 1,
      groups: [group, { id: 3 }],
      collections: [
        { ...collection, icon: 'rocket_launch', color: 'chartreuse' },
        { ...collection, id: 'c2', groupId: 'gone' },
        { id: 'c3' },
      ],
    });

    expect(await loadCollections()).toEqual({
      groups: [group],
      collections: [
        { ...collection, icon: 'folder', color: 'purple' },
        {
          id: 'c2',
          name: collection.name,
          icon: 'restaurant',
          color: 'red',
          createdAt: collection.createdAt,
        },
      ],
    });
  });

  it('rejects when storage cannot be written', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));

    await expect(saveCollections({ collections: [], groups: [] })).rejects.toThrow('disk full');
  });
});
