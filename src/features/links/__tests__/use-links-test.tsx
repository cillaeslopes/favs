import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { LinksProvider, useLinks, useStoredLinks } from '../hooks/use-links';
import { loadLinks, saveLinks } from '../services/links-storage';
import type { SavedLink } from '../types';

const existing: SavedLink = {
  id: 'old',
  title: 'Already saved',
  url: 'https://example.com/old',
  tags: [],
  createdAt: '2026-11-20T09:00:00Z',
};

function withLinks(initialLinks: SavedLink[]) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <LinksProvider initialLinks={initialLinks}>{children}</LinksProvider>;
  };
}

describe('useLinks', () => {
  beforeEach(() => AsyncStorage.clear());
  afterEach(() => jest.restoreAllMocks());

  it('adds a link to the top of the list and stores the whole list', async () => {
    const { result } = await renderHook(() => useLinks(), { wrapper: withLinks([existing]) });

    const added = await act(() =>
      result.current.addLink({
        url: 'https://example.com/new',
        title: 'New one',
        placeholderColor: 'teal',
      }),
    );

    expect(result.current.links.map((link) => link.id)).toEqual([added.id, 'old']);
    expect(await loadLinks()).toEqual([added, existing]);
  });

  it('keeps the list unchanged when storing fails', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));
    const { result } = await renderHook(() => useLinks(), { wrapper: withLinks([existing]) });

    await act(async () => {
      await expect(
        result.current.addLink({
          url: 'https://example.com/new',
          title: 'New one',
          placeholderColor: 'teal',
        }),
      ).rejects.toThrow('disk full');
    });

    expect(result.current.links).toEqual([existing]);
  });
});

describe('useStoredLinks', () => {
  beforeEach(() => AsyncStorage.clear());

  it('is null until the saved links are read', async () => {
    await saveLinks([existing]);
    const { result } = await renderHook(() => useStoredLinks());

    await waitFor(() => expect(result.current).toEqual([existing]));
  });
});
