import {
  placeholderColorFromSeed,
  randomPlaceholderColor,
  toPlaceholderColor,
  type PlaceholderColor,
} from '@/theme'

import type { SavedLink } from '../types'

/** A random star color for a new link: any color. `random` is injectable for tests. */
export function pickPlaceholderColor(
  random: () => number = Math.random
): PlaceholderColor {
  return randomPlaceholderColor(random)
}

/**
 * The link's star color. Links saved with a named color from before (e.g. `teal`) keep that exact
 * color. Links saved before colors existed get a stable one derived from their id, so it doesn't
 * change between renders or restarts.
 */
export function placeholderColorOf(
  link: Pick<SavedLink, 'id' | 'placeholderColor'>
): PlaceholderColor {
  const stored = toPlaceholderColor(link.placeholderColor)
  if (stored) {
    return stored
  }
  let hash = 0
  for (const character of link.id) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  }
  return placeholderColorFromSeed(hash)
}
