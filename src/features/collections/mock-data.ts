import type { Collection } from './types';

/** Mock data until persistence exists. */
export const mockCollections: Collection[] = [
  { id: 'c1', name: 'Recipes to try', icon: 'restaurant', linkCount: 24 },
  { id: 'c2', name: 'Travel ideas', icon: 'flight', linkCount: 12 },
  { id: 'c3', name: 'Reading list', icon: 'menu_book', linkCount: 31 },
  { id: 'c4', name: 'Design inspiration', icon: 'palette', linkCount: 18 },
  { id: 'c5', name: 'Dev resources', icon: 'code', linkCount: 1 },
];
