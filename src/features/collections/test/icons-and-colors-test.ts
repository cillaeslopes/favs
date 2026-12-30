import { resources } from '@/i18n'
import {
  COLLECTION_COLORS,
  collectionColors,
  collectionIconColors,
  colors,
  toCollectionColor,
} from '@/theme'

import {
  COLLECTION_ICON_CHOICES,
  COLLECTION_ICON_GROUPS,
  getIconGlyph,
  getIconTags,
  isCollectionIcon,
  MAIN_COLLECTION_ICONS,
  toCollectionIcon,
} from '../icons'

/** A `#RRGGBB` color's channels, linearized (0–1). */
function linear(hex: string): [number, number, number] {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return [r, g, b]
}

/** WCAG contrast ratio between two `#RRGGBB` colors. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = linear(hex)
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05)
}

/** Perceptual distance between two `#RRGGBB` colors (Euclidean distance in OKLab). */
function distance(a: string, b: string): number {
  const oklab = (hex: string) => {
    const [r, g, b] = linear(hex)
    const [l, m, s] = [
      0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b,
      0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b,
      0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b,
    ].map(Math.cbrt) as [number, number, number]
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ]
  }
  const [p, q] = [oklab(a), oklab(b)]
  return Math.hypot(...p.map((value, i) => value - (q[i] ?? 0)))
}

describe('collection icons and colors', () => {
  it.each(['en', 'pt-BR'] as const)(
    'have %s labels for colors and every icon choice',
    language => {
      const { icons, colors } = resources[language].collections

      // Screen readers say these names, and search matches them.
      for (const icon of COLLECTION_ICON_CHOICES) {
        expect(icons).toHaveProperty(icon)
      }
      const { iconGroups } = resources[language].collections
      for (const group of COLLECTION_ICON_GROUPS) {
        expect(iconGroups).toHaveProperty(group.id)
      }
      // No leftover names: only offered icons have one.
      for (const icon of Object.keys(icons)) {
        expect(isCollectionIcon(icon)).toBe(true)
      }
      for (const color of COLLECTION_COLORS) {
        expect(colors).toHaveProperty(color)
      }
    }
  )

  it('offer each icon choice once, in one group, starting with the main ones', () => {
    expect(new Set(COLLECTION_ICON_GROUPS.map(({ id }) => id)).size).toBe(
      COLLECTION_ICON_GROUPS.length
    )
    expect(new Set(COLLECTION_ICON_CHOICES).size).toBe(
      COLLECTION_ICON_CHOICES.length
    )
    expect(
      COLLECTION_ICON_CHOICES.slice(0, MAIN_COLLECTION_ICONS.length)
    ).toEqual([...MAIN_COLLECTION_ICONS])
    expect(new Set(Object.values(collectionColors)).size).toBe(
      COLLECTION_COLORS.length
    )
  })

  it('read older icon names as their current Lucide name', () => {
    // Pre-Lucide Material names.
    expect(toCollectionIcon('restaurant')).toBe('utensils')
    expect(toCollectionIcon('music_note')).toBe('eighth-notes')
    // `shirt` is offered again (Clothing): the old `checkroom` gets it back.
    expect(toCollectionIcon('checkroom')).toBe('shirt')
    // Component-style names.
    expect(toCollectionIcon('PawPrint')).toBe('paw-print')
    expect(toCollectionIcon('Gamepad2')).toBe('gamepad-2')
    // Lucide aliases: icons Lucide renamed.
    expect(toCollectionIcon('music')).toBe('eighth-notes')
    expect(toCollectionIcon('paw-print')).toBe('paw-print')
    expect(toCollectionIcon('amphora')).toBe('amphora')
  })

  it('give no icon for one that is no longer offered, under any of its names', () => {
    // A Lucide icon that isn't (or is no longer) in the groups.
    expect(toCollectionIcon('castle')).toBeNull()
    expect(toCollectionIcon('Castle')).toBeNull()
    // Pre-Lucide names whose Lucide match isn't offered.
    expect(toCollectionIcon('code')).toBeNull()
    expect(toCollectionIcon('eco')).toBeNull()
    expect(isCollectionIcon('castle')).toBe(false)
    expect(toCollectionIcon('not-an-icon')).toBeNull()
    expect(toCollectionIcon('toString')).toBeNull()
    expect(toCollectionIcon(42)).toBeNull()
  })

  it('draw each icon with its own font character, and unknown ones as a folder', () => {
    const glyphs = new Set(COLLECTION_ICON_CHOICES.map(getIconGlyph))
    expect(glyphs.size).toBe(COLLECTION_ICON_CHOICES.length)
    expect(getIconGlyph('no-such-icon')).toBe(getIconGlyph('folder'))
    // A real Lucide icon that isn't offered draws a folder too.
    expect(getIconGlyph('castle')).toBe(getIconGlyph('folder'))
  })

  it("have Lucide's keywords for search", () => {
    expect(getIconTags('heart')).toContain('love')
  })

  it('keep the icon on every color visible (≥ 3:1), white or ink', () => {
    const low = COLLECTION_COLORS.filter(
      color =>
        contrast(collectionColors[color], colors[collectionIconColors[color]]) <
        3
    )

    expect(low).toEqual([])
  })

  it('draw each color with whichever icon color contrasts more', () => {
    for (const color of COLLECTION_COLORS) {
      const background = collectionColors[color]
      const best =
        (
          contrast(background, colors.onPrimary) >=
          contrast(background, colors.onAccent)
        ) ?
          'onPrimary'
        : 'onAccent'
      expect([color, collectionIconColors[color]]).toEqual([color, best])
    }
  })

  it('look different from each other (OKLab distance ≥ 0.1)', () => {
    const tooClose = COLLECTION_COLORS.flatMap((a, i) =>
      COLLECTION_COLORS.slice(i + 1)
        .filter(b => distance(collectionColors[a], collectionColors[b]) < 0.1)
        .map(b => `${a}/${b}`)
    )

    expect(tooClose).toEqual([])
  })

  it('read colors from before the current set as their closest match', () => {
    expect(toCollectionColor('pink')).toBe('pink')
    expect(toCollectionColor('tangerine')).toBe('orange')
    expect(toCollectionColor('lagoon')).toBe('teal')
    expect(toCollectionColor('slate')).toBe('graphite')
    expect(toCollectionColor('neon')).toBeNull()
    expect(toCollectionColor('toString')).toBeNull()
  })
})
