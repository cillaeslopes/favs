import { act, renderHook } from '@testing-library/react-native';

import { useSelection } from '../use-selection';

describe('useSelection', () => {
  it('starts inactive and empty', async () => {
    const { result } = await renderHook(() => useSelection());

    expect(result.current.active).toBe(false);
    expect(result.current.count).toBe(0);
  });

  it('starts selection mode with or without a first item', async () => {
    const { result } = await renderHook(() => useSelection());

    await act(async () => result.current.start());
    expect(result.current.active).toBe(true);
    expect(result.current.count).toBe(0);

    await act(async () => result.current.start('a'));
    expect([...result.current.selected]).toEqual(['a']);
  });

  it('toggles items, selects all and clears', async () => {
    const { result } = await renderHook(() => useSelection());
    await act(async () => result.current.start('a'));

    await act(async () => result.current.toggle('b'));
    await act(async () => result.current.toggle('a'));
    expect([...result.current.selected]).toEqual(['b']);
    expect(result.current.isSelected('a')).toBe(false);

    await act(async () => result.current.selectAll(['a', 'b', 'c']));
    expect(result.current.count).toBe(3);

    await act(async () => result.current.clear());
    expect(result.current.active).toBe(false);
    expect(result.current.count).toBe(0);
  });
});
