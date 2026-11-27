import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { LinksProvider, useLink, useLinks, useStoredLinks } from '../hooks/use-links';
import { deleteStoredImage } from '../services/link-image';
import { loadLinks, saveLinks } from '../services/links-storage';
import type { NewLink, SavedLink } from '../types';

jest.mock('../services/link-image', () => ({
  ...jest.requireActual('../services/link-image'),
  deleteStoredImage: jest.fn(),
}));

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

describe('updating and deleting', () => {
  const stored: SavedLink = {
    id: 'pic',
    title: 'With a photo',
    url: 'https://example.com/pic',
    imageUrl: 'file:///documents/link-images/pic.jpg',
    placeholderColor: 'pink',
    tags: ['keep'],
    createdAt: '2026-11-21T09:00:00Z',
  };

  const draft: NewLink = {
    url: stored.url,
    title: stored.title,
    imageUrl: stored.imageUrl,
    placeholderColor: 'pink',
  };

  beforeEach(() => AsyncStorage.clear());

  it('replaces a link in place, keeping id, tags and date', async () => {
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([existing, stored]),
    });

    const updated = await act(() =>
      result.current.updateLink('pic', {
        url: 'https://example.com/new',
        title: 'Renamed',
        imageUrl: 'https://example.com/new.png',
        placeholderColor: 'blue',
      }),
    );

    expect(updated).toEqual({
      ...stored,
      url: 'https://example.com/new',
      title: 'Renamed',
      imageUrl: 'https://example.com/new.png',
      placeholderColor: 'blue',
    });
    expect(result.current.links).toEqual([existing, updated]);
    expect(await loadLinks()).toEqual([existing, updated]);
    expect(deleteStoredImage).toHaveBeenCalledWith('file:///documents/link-images/pic.jpg');
  });

  it('removes the image field when the image is removed', async () => {
    const { result } = await renderHook(() => useLinks(), { wrapper: withLinks([stored]) });

    const updated = await act(() =>
      result.current.updateLink('pic', { ...draft, imageUrl: undefined }),
    );

    expect(updated).not.toHaveProperty('imageUrl');
  });

  it('keeps the stored file when the image is unchanged', async () => {
    const { result } = await renderHook(() => useLinks(), { wrapper: withLinks([stored]) });

    await act(() => result.current.updateLink('pic', { ...draft, title: 'Renamed' }));

    expect(deleteStoredImage).not.toHaveBeenCalled();
  });

  it('deletes a link and its stored image', async () => {
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([existing, stored]),
    });

    await act(() => result.current.deleteLink('pic'));

    expect(result.current.links).toEqual([existing]);
    expect(await loadLinks()).toEqual([existing]);
    expect(deleteStoredImage).toHaveBeenCalledWith('file:///documents/link-images/pic.jpg');
  });

  it('deletes several links in one write, with their stored images', async () => {
    const other: SavedLink = {
      ...stored,
      id: 'pic2',
      imageUrl: 'file:///documents/link-images/2.jpg',
    };
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([existing, stored, other]),
    });
    const setItem = jest.spyOn(AsyncStorage, 'setItem');

    await act(() => result.current.deleteLinks(['pic', 'pic2']));

    expect(setItem).toHaveBeenCalledTimes(1);
    expect(result.current.links).toEqual([existing]);
    expect(await loadLinks()).toEqual([existing]);
    expect(deleteStoredImage).toHaveBeenCalledWith('file:///documents/link-images/pic.jpg');
    expect(deleteStoredImage).toHaveBeenCalledWith('file:///documents/link-images/2.jpg');
  });

  it('keeps everything when storing the deletion fails', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));
    const { result } = await renderHook(() => useLinks(), { wrapper: withLinks([stored]) });

    await act(async () => {
      await expect(result.current.deleteLink('pic')).rejects.toThrow('disk full');
    });

    expect(result.current.links).toEqual([stored]);
    expect(deleteStoredImage).not.toHaveBeenCalled();
  });

  it('finds a link by id', async () => {
    const { result } = await renderHook(() => [useLink('pic'), useLink('gone')], {
      wrapper: withLinks([stored]),
    });

    expect(result.current).toEqual([stored, undefined]);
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
