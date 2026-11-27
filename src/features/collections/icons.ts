import type { IconName } from '@/components/ui';

/** Icons a user can give a collection (Material Symbols), in the order they're offered. */
export const COLLECTION_ICONS = [
  'folder',
  'favorite',
  'restaurant',
  'flight',
  'menu_book',
  'palette',
  'code',
  'music_note',
  'movie',
  'shopping_bag',
  'fitness_center',
  'school',
  'work',
  'home',
  'pets',
  'sports_esports',
  'photo_camera',
  'lightbulb',
] as const satisfies readonly IconName[];

export type CollectionIcon = (typeof COLLECTION_ICONS)[number];

export const DEFAULT_COLLECTION_ICON: CollectionIcon = 'folder';

export function isCollectionIcon(value: unknown): value is CollectionIcon {
  return typeof value === 'string' && (COLLECTION_ICONS as readonly string[]).includes(value);
}
