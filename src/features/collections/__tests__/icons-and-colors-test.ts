import { resources } from '@/i18n';
import { COLLECTION_COLORS, collectionColors } from '@/theme';

import {
  COLLECTION_ICON_CHOICES,
  COLLECTION_ICON_GROUPS,
  getIconGlyph,
  getIconTags,
  isCollectionIcon,
  MAIN_COLLECTION_ICONS,
  toCollectionIcon,
} from '../icons';

/** WCAG relative luminance of a `#RRGGBB` color. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrastWithWhite = (hex: string) => 1.05 / (luminance(hex) + 0.05);

/** Shared with the link-image placeholders, which predate this rule. */
const KNOWN_LOW_CONTRAST = ['tangerine', 'green'];

describe('collection icons and colors', () => {
  it.each(['en', 'pt-BR'] as const)(
    'have %s labels for colors and every icon choice',
    (language) => {
      const { icons, colors } = resources[language].collections;

      // Screen readers say these names, and search matches them.
      for (const icon of COLLECTION_ICON_CHOICES) expect(icons).toHaveProperty(icon);
      const { iconGroups } = resources[language].collections;
      for (const group of COLLECTION_ICON_GROUPS) expect(iconGroups).toHaveProperty(group.id);
      // No leftover names: only offered icons have one.
      for (const icon of Object.keys(icons)) expect(isCollectionIcon(icon)).toBe(true);
      for (const color of COLLECTION_COLORS) expect(colors).toHaveProperty(color);
    },
  );

  it('offer each icon choice once, in one group, starting with the main ones', () => {
    expect(new Set(COLLECTION_ICON_GROUPS.map(({ id }) => id)).size).toBe(
      COLLECTION_ICON_GROUPS.length,
    );
    expect(new Set(COLLECTION_ICON_CHOICES).size).toBe(COLLECTION_ICON_CHOICES.length);
    expect(COLLECTION_ICON_CHOICES.slice(0, MAIN_COLLECTION_ICONS.length)).toEqual([
      ...MAIN_COLLECTION_ICONS,
    ]);
    expect(new Set(Object.values(collectionColors)).size).toBe(COLLECTION_COLORS.length);
  });

  it('read older icon names as their current Lucide name', () => {
    // Pre-Lucide Material names.
    expect(toCollectionIcon('restaurant')).toBe('utensils');
    expect(toCollectionIcon('music_note')).toBe('eighth-notes');
    // Component-style names.
    expect(toCollectionIcon('PawPrint')).toBe('paw-print');
    expect(toCollectionIcon('Gamepad2')).toBe('gamepad-2');
    // Lucide aliases: icons Lucide renamed.
    expect(toCollectionIcon('music')).toBe('eighth-notes');
    expect(toCollectionIcon('paw-print')).toBe('paw-print');
    expect(toCollectionIcon('amphora')).toBe('amphora');
  });

  it('give no icon for one that is no longer offered, under any of its names', () => {
    // A Lucide icon that isn't (or is no longer) in the groups.
    expect(toCollectionIcon('anchor')).toBeNull();
    expect(toCollectionIcon('Anchor')).toBeNull();
    // Pre-Lucide names whose Lucide match isn't offered.
    expect(toCollectionIcon('code')).toBeNull();
    expect(toCollectionIcon('eco')).toBeNull();
    expect(isCollectionIcon('anchor')).toBe(false);
    expect(toCollectionIcon('not-an-icon')).toBeNull();
    expect(toCollectionIcon('toString')).toBeNull();
    expect(toCollectionIcon(42)).toBeNull();
  });

  it('draw each icon with its own font character, and unknown ones as a folder', () => {
    const glyphs = new Set(COLLECTION_ICON_CHOICES.map(getIconGlyph));
    expect(glyphs.size).toBe(COLLECTION_ICON_CHOICES.length);
    expect(getIconGlyph('no-such-icon')).toBe(getIconGlyph('folder'));
    // A real Lucide icon that isn't offered draws a folder too.
    expect(getIconGlyph('anchor')).toBe(getIconGlyph('folder'));
  });

  it("have Lucide's keywords for search", () => {
    expect(getIconTags('heart')).toContain('love');
  });

  it('keep the white icon visible (≥ 3:1), apart from the known exceptions', () => {
    const low = COLLECTION_COLORS.filter((color) => contrastWithWhite(collectionColors[color]) < 3);

    expect(low).toEqual(KNOWN_LOW_CONTRAST);
  });
});
