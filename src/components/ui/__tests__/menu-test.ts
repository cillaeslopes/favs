import { MENU_WIDTH, placeMenu } from '../menu';

const window = { width: 390, height: 844 };
const insets = { top: 24, bottom: 16 };

describe('placeMenu', () => {
  it('opens below the anchor, its right edge at the anchor', () => {
    expect(placeMenu({ x: 360, y: 200 }, 3, window, insets)).toEqual({
      left: 360 - MENU_WIDTH,
      top: 204,
    });
  });

  it('opens above the anchor when it would go past the bottom', () => {
    const { top } = placeMenu({ x: 360, y: 800 }, 3, window, insets);

    expect(top).toBeLessThan(800);
    expect(top + 3 * 48 + 16).toBeLessThanOrEqual(800);
  });

  it('stays inside the screen horizontally', () => {
    expect(placeMenu({ x: 20, y: 200 }, 3, window, insets).left).toBe(8);
    expect(placeMenu({ x: 999, y: 200 }, 3, window, insets).left).toBe(390 - MENU_WIDTH - 8);
  });
});
