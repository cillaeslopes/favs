import { render, screen } from '@testing-library/react-native';

import { isSwipeSideRevealed, SwipeAction } from '../components/swipe-action';

describe('<SwipeAction />', () => {
  it("shows the action's name, hidden from screen readers (the card's menu has it)", async () => {
    await render(
      <SwipeAction
        side="start"
        icon="delete"
        label="Delete"
        tone="danger"
        translation={{ value: 120 }}
      />,
    );

    expect(screen.getByText('Delete', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('Delete')).toBeNull();
  });
});

describe('isSwipeSideRevealed', () => {
  it('shows delete (start) only while the card moves right, edit (end) only while it moves left', () => {
    expect(isSwipeSideRevealed('start', 40)).toBe(true);
    expect(isSwipeSideRevealed('end', 40)).toBe(false);
    expect(isSwipeSideRevealed('start', -40)).toBe(false);
    expect(isSwipeSideRevealed('end', -40)).toBe(true);
    expect(isSwipeSideRevealed('start', 0)).toBe(false);
    expect(isSwipeSideRevealed('end', 0)).toBe(false);
  });
});
