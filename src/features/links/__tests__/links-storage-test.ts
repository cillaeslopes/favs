import AsyncStorage from '@react-native-async-storage/async-storage'

import {
  LINKS_STORAGE_KEY,
  loadLinks,
  saveLinks,
} from '../services/links-storage'
import type { SavedLink } from '../types'
import { palette } from '@/theme'

const link: SavedLink = {
  id: 'l1',
  title: 'Designing calm interfaces',
  url: 'https://example.com/calm',
  imageUrl: 'https://example.com/cover.png',
  tags: ['design'],
  createdAt: '2026-11-25T12:00:00Z',
}

describe('links storage', () => {
  beforeEach(() => AsyncStorage.clear())
  afterEach(() => jest.restoreAllMocks())

  it('round-trips saved links', async () => {
    await saveLinks([link, { ...link, id: 'l2', imageUrl: undefined }])

    expect(await loadLinks()).toEqual([
      link,
      { ...link, id: 'l2', imageUrl: undefined },
    ])
  })

  it('is empty when nothing was saved', async () => {
    expect(await loadLinks()).toEqual([])
  })

  it.each([
    ['invalid JSON', '{not json'],
    ['an unknown version', JSON.stringify({ version: 99, links: [link] })],
    ['a bare array', JSON.stringify([link])],
  ])('is empty for %s', async (_case, raw) => {
    await AsyncStorage.setItem(LINKS_STORAGE_KEY, raw)

    expect(await loadLinks()).toEqual([])
  })

  it('skips entries that are not valid links', async () => {
    const stored = {
      version: 1,
      links: [link, { id: 'x' }, null, { ...link, tags: [1] }],
    }
    await AsyncStorage.setItem(LINKS_STORAGE_KEY, JSON.stringify(stored))

    expect(await loadLinks()).toEqual([link])
  })

  it("drops a star color it can't read", async () => {
    const stored = {
      version: 1,
      links: [{ ...link, placeholderColor: 'gold' }],
    }
    await AsyncStorage.setItem(LINKS_STORAGE_KEY, JSON.stringify(stored))

    expect(await loadLinks()).toEqual([link])
  })

  it('keeps star colors as #RRGGBB: named ones from before become their exact color', async () => {
    const stored = {
      version: 1,
      links: [
        { ...link, placeholderColor: 'teal' },
        { ...link, id: 'l2', placeholderColor: palette.purple.toLowerCase() },
      ],
    }
    await AsyncStorage.setItem(LINKS_STORAGE_KEY, JSON.stringify(stored))

    expect(
      (await loadLinks()).map(({ placeholderColor }) => placeholderColor)
    ).toEqual([palette.teal, palette.purple])
  })

  it('keeps valid collections and drops invalid ones', async () => {
    const stored = {
      version: 1,
      links: [
        { ...link, collectionIds: ['c1', 'c2'] },
        { ...link, id: 'l2', collectionIds: 'c1' },
        { ...link, id: 'l3', collectionIds: [1] },
      ],
    }
    await AsyncStorage.setItem(LINKS_STORAGE_KEY, JSON.stringify(stored))

    expect(await loadLinks()).toEqual([
      { ...link, collectionIds: ['c1', 'c2'] },
      { ...link, id: 'l2' },
      { ...link, id: 'l3' },
    ])
  })

  it('is empty when storage cannot be read', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'))

    expect(await loadLinks()).toEqual([])
  })

  it('rejects when storage cannot be written', async () => {
    jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('disk full'))

    await expect(saveLinks([link])).rejects.toThrow('disk full')
  })
})
