import { PLACEHOLDER_COLORS } from '@/theme';

import { pickPlaceholderColor, placeholderColorOf } from '../services/placeholder-color';

describe('pickPlaceholderColor', () => {
  it('maps the whole random range onto the colors', () => {
    expect(pickPlaceholderColor(() => 0)).toBe(PLACEHOLDER_COLORS[0]);
    expect(pickPlaceholderColor(() => 0.9999)).toBe(PLACEHOLDER_COLORS.at(-1));
    expect(pickPlaceholderColor(() => 1)).toBe(PLACEHOLDER_COLORS.at(-1));
  });

  it('never picks the logo colors', () => {
    expect(PLACEHOLDER_COLORS).not.toContain('primary');
    expect(PLACEHOLDER_COLORS).not.toContain('accent');
  });
});

describe('placeholderColorOf', () => {
  it('uses the saved color', () => {
    expect(placeholderColorOf({ id: 'a', placeholderColor: 'teal' })).toBe('teal');
  });

  it('derives a stable color from the id for older links', () => {
    const color = placeholderColorOf({ id: 'l1' });

    expect(PLACEHOLDER_COLORS).toContain(color);
    expect(placeholderColorOf({ id: 'l1' })).toBe(color);
  });
});
