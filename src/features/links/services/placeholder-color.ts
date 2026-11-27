import { isPlaceholderColor, PLACEHOLDER_COLORS, type PlaceholderColor } from '@/theme';

import type { SavedLink } from '../types';

/** A random star color for a new link. `random` is injectable for tests. */
export function pickPlaceholderColor(random: () => number = Math.random): PlaceholderColor {
  const index = Math.min(
    Math.floor(random() * PLACEHOLDER_COLORS.length),
    PLACEHOLDER_COLORS.length - 1,
  );
  return PLACEHOLDER_COLORS[index];
}

/**
 * The link's star color. Links saved before colors existed get a stable one derived from their
 * id, so the color doesn't change between renders or restarts.
 */
export function placeholderColorOf(
  link: Pick<SavedLink, 'id' | 'placeholderColor'>,
): PlaceholderColor {
  if (isPlaceholderColor(link.placeholderColor)) return link.placeholderColor;
  let hash = 0;
  for (const character of link.id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return PLACEHOLDER_COLORS[hash % PLACEHOLDER_COLORS.length];
}
