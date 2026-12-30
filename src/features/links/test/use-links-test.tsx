import { act, renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'

import { LinksProvider, useLink, useLinks } from '../hooks/use-links'
import type { NewLink, SavedLink } from '../types'
import {
  apiRequest,
  failNextRequest,
  savedLinks,
  seedApi,
} from '@/lib/test/fake-api'
import { palette } from '@/theme'

const existing: SavedLink = {
  id: 'old',
  title: 'Already saved',
  url: 'https://example.com/old',
  tags: [],
  createdAt: '2026-11-20T09:00:00Z',
}

function withLinks(initialLinks: SavedLink[]) {
  seedApi({ links: initialLinks })
  return function Wrapper({ children }: { children: ReactNode }) {
    return <LinksProvider initialLinks={initialLinks}>{children}</LinksProvider>
  }
}

describe('useLinks', () => {
  afterEach(() => jest.restoreAllMocks())

  it('saves a link and adds it to the top of the list', async () => {
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([existing]),
    })

    const added = await act(() =>
      result.current.addLink({
        url: 'https://example.com/new',
        title: 'New one',
        placeholderColor: palette.teal,
      })
    )

    expect(result.current.links.map(link => link.id)).toEqual([added.id, 'old'])
    expect(savedLinks()).toEqual([added, existing])
  })

  it('keeps the list unchanged when saving fails', async () => {
    failNextRequest()
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([existing]),
    })

    await act(async () => {
      await expect(
        result.current.addLink({
          url: 'https://example.com/new',
          title: 'New one',
          placeholderColor: palette.teal,
        })
      ).rejects.toThrow('API error')
    })

    expect(result.current.links).toEqual([existing])
  })
})

describe('updating and deleting', () => {
  const stored: SavedLink = {
    id: 'pic',
    title: 'With a photo',
    url: 'https://example.com/pic',
    imageUrl: 'https://example.com/pic.jpg',
    placeholderColor: palette.pink,
    tags: ['keep'],
    createdAt: '2026-11-21T09:00:00Z',
  }

  const draft: NewLink = {
    url: stored.url,
    title: stored.title,
    imageUrl: stored.imageUrl,
    placeholderColor: palette.pink,
  }

  it('replaces a link in place, keeping id, tags and date', async () => {
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([existing, stored]),
    })

    const updated = await act(() =>
      result.current.updateLink('pic', {
        url: 'https://example.com/new',
        title: 'Renamed',
        imageUrl: 'https://example.com/new.png',
        placeholderColor: palette.blue,
      })
    )

    expect(updated).toEqual({
      ...stored,
      url: 'https://example.com/new',
      title: 'Renamed',
      imageUrl: 'https://example.com/new.png',
      placeholderColor: palette.blue,
    })
    expect(result.current.links).toEqual([existing, updated])
    expect(savedLinks()).toEqual([existing, updated])
  })

  it('removes the image field when the image is removed', async () => {
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([stored]),
    })

    const updated = await act(() =>
      result.current.updateLink('pic', { ...draft, imageUrl: undefined })
    )

    expect(updated).not.toHaveProperty('imageUrl')
  })

  it('deletes a link', async () => {
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([existing, stored]),
    })

    await act(() => result.current.deleteLink('pic'))

    expect(result.current.links).toEqual([existing])
    expect(savedLinks()).toEqual([existing])
  })

  it('deletes several links in one request', async () => {
    const other: SavedLink = {
      ...stored,
      id: 'pic2',
      imageUrl: 'https://example.com/2.jpg',
    }
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([existing, stored, other]),
    })

    await act(() => result.current.deleteLinks(['pic', 'pic2']))

    expect(apiRequest).toHaveBeenCalledTimes(1)
    expect(result.current.links).toEqual([existing])
    expect(savedLinks()).toEqual([existing])
  })

  it('keeps everything when the deletion fails', async () => {
    failNextRequest()
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([stored]),
    })

    await act(async () => {
      await expect(result.current.deleteLink('pic')).rejects.toThrow(
        'API error'
      )
    })

    expect(result.current.links).toEqual([stored])
  })

  it("sets one link's collections, and removes the field when there are none", async () => {
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([stored]),
    })

    await act(() => result.current.setLinkCollections('pic', ['c2', 'c1']))
    expect(result.current.links[0].collectionIds).toEqual(['c2', 'c1'])

    await act(() => result.current.setLinkCollections('pic', []))
    expect(result.current.links[0]).not.toHaveProperty('collectionIds')
    expect(savedLinks()).toEqual([stored])
  })

  it('adds several links to collections without duplicates, in one request', async () => {
    const inOne = { ...existing, collectionIds: ['c1'] }
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([inOne, stored]),
    })

    await act(() =>
      result.current.addToCollections(['old', 'pic'], ['c1', 'c3'])
    )

    expect(apiRequest).toHaveBeenCalledTimes(1)
    expect(result.current.links.map(link => link.collectionIds)).toEqual([
      ['c1', 'c3'],
      ['c1', 'c3'],
    ])
  })

  it('replaces tags when an update has them, and keeps them otherwise', async () => {
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([stored]),
    })

    const kept = await act(() =>
      result.current.updateLink('pic', { ...draft, title: 'New' })
    )
    expect(kept.tags).toEqual(['keep'])

    const replaced = await act(() =>
      result.current.updateLink('pic', { ...draft, tags: ['fresh', 'new'] })
    )
    expect(replaced.tags).toEqual(['fresh', 'new'])
  })

  it('creates a link with its tags', async () => {
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([]),
    })

    const added = await act(() =>
      result.current.addLink({ ...draft, tags: ['one'] })
    )

    expect(added.tags).toEqual(['one'])
  })

  it('keeps collections when an update leaves them out', async () => {
    const inOne = { ...stored, collectionIds: ['c4'] }
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks([inOne]),
    })

    const updated = await act(() =>
      result.current.updateLink('pic', { ...draft, title: 'New' })
    )

    expect(updated.collectionIds).toEqual(['c4'])
  })

  it('finds a link by id', async () => {
    const { result } = await renderHook(
      () => [useLink('pic'), useLink('gone')],
      {
        wrapper: withLinks([stored]),
      }
    )

    expect(result.current).toEqual([stored, undefined])
  })
})

describe('deleting tags and leaving collections', () => {
  afterEach(() => jest.restoreAllMocks())

  const tagged = (
    id: string,
    tags: string[],
    collectionIds?: string[]
  ): SavedLink => ({
    ...existing,
    id,
    tags,
    ...(collectionIds ? { collectionIds } : {}),
  })

  it('removes tags from every link, ignoring case, in one request', async () => {
    const links = [
      tagged('a', ['Recipes', 'travel']),
      tagged('b', ['recipes']),
      tagged('c', ['work']),
    ]
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks(links),
    })

    await act(() => result.current.deleteTags(['recipes', 'WORK']))

    expect(result.current.links.map(({ tags }) => tags)).toEqual([
      ['travel'],
      [],
      [],
    ])
    expect(apiRequest).toHaveBeenCalledTimes(1)
    expect(savedLinks()).toEqual(result.current.links)
  })

  it('keeps the tags when saving fails', async () => {
    const links = [tagged('a', ['recipes'])]
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks(links),
    })
    failNextRequest()

    await act(async () => {
      await expect(result.current.deleteTags(['recipes'])).rejects.toThrow(
        'API error'
      )
    })

    expect(result.current.links).toEqual(links)
  })

  it('takes links out of collections, dropping the field when none are left', async () => {
    const links = [
      tagged('a', [], ['c1', 'c2']),
      tagged('b', [], ['c1']),
      tagged('c', []),
    ]
    const { result } = await renderHook(() => useLinks(), {
      wrapper: withLinks(links),
    })

    await act(async () => result.current.removeFromCollections(['c1']))

    expect(result.current.links).toEqual([
      tagged('a', [], ['c2']),
      tagged('b', []),
      tagged('c', []),
    ])
    // The API already did it when it deleted the collections.
    expect(apiRequest).not.toHaveBeenCalled()
  })
})

it('keeps changes made while another request runs', async () => {
  const other = { ...existing, id: 'other' }
  const { result } = await renderHook(() => useLinks(), {
    wrapper: withLinks([existing, other]),
  })

  // Both start from the same render.
  const { deleteLink } = result.current
  await act(() => Promise.all([deleteLink('old'), deleteLink('other')]))

  expect(result.current.links).toEqual([])
})
