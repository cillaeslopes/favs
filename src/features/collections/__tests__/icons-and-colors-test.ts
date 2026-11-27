import { resources } from '@/i18n';
import { COLLECTION_COLORS, collectionColors } from '@/theme';

import { COLLECTION_ICONS } from '../icons';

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
  it.each(['en', 'pt-BR'] as const)('all have a %s label', (language) => {
    const { icons, colors } = resources[language].collections;

    for (const icon of COLLECTION_ICONS) expect(icons).toHaveProperty(icon);
    for (const color of COLLECTION_COLORS) expect(colors).toHaveProperty(color);
  });

  it('are unique', () => {
    expect(new Set(COLLECTION_ICONS).size).toBe(COLLECTION_ICONS.length);
    expect(new Set(Object.values(collectionColors)).size).toBe(COLLECTION_COLORS.length);
  });

  it('keep the white icon visible (≥ 3:1), apart from the known exceptions', () => {
    const low = COLLECTION_COLORS.filter((color) => contrastWithWhite(collectionColors[color]) < 3);

    expect(low).toEqual(KNOWN_LOW_CONTRAST);
  });
});
