import type { Collection } from '@/features/collections'
import { palette } from '@/theme'

import {
  buildExport,
  exportFileName,
  parseImport,
  urlKey,
} from '../services/links-transfer'
import type { SavedLink } from '../types'

const collections: Collection[] = [
  {
    id: 'c1',
    name: 'Recipes',
    icon: 'utensils',
    color: 'red',
    groupId: 'g1',
    createdAt: '',
  },
  {
    id: 'c2',
    name: 'Reading',
    icon: 'book-open',
    color: 'green',
    createdAt: '',
  },
]
const groups = [{ id: 'g1', name: 'Weekend' }]

const bread: SavedLink = {
  id: 'l1',
  title: 'Bread',
  url: 'https://example.com/bread',
  imageUrl: 'https://example.com/bread.jpg',
  placeholderColor: palette.teal,
  collectionIds: ['c1', 'c2', 'gone'],
  tags: ['baking'],
  createdAt: '2026-11-20T09:00:00.000Z',
}
const photo: SavedLink = {
  id: 'l2',
  title: 'Photo',
  url: 'https://example.com/photo',
  tags: [],
  createdAt: '2026-11-21T09:00:00.000Z',
}

describe('buildExport', () => {
  it('lists each link with its collections (and their group)', () => {
    expect(buildExport([bread, photo], collections, groups)).toEqual([
      {
        url: 'https://example.com/bread',
        title: 'Bread',
        tags: ['baking'],
        createdAt: '2026-11-20T09:00:00.000Z',
        imageUrl: 'https://example.com/bread.jpg',
        collections: [
          { name: 'Recipes', icon: 'utensils', color: 'red', group: 'Weekend' },
          { name: 'Reading', icon: 'book-open', color: 'green' },
        ],
      },
      {
        url: 'https://example.com/photo',
        title: 'Photo',
        tags: [],
        createdAt: '2026-11-21T09:00:00.000Z',
      },
    ])
  })
})

describe('exportFileName', () => {
  it("is dated with the device's local date", () => {
    expect(exportFileName(new Date(2026, 0, 5, 12))).toBe(
      'favs-links-2026-01-05.fav'
    )
  })
})

describe('parseImport', () => {
  it('rejects text that is not a JSON array', () => {
    expect(parseImport('not json')).toBeNull()
    expect(parseImport('{"links": []}')).toBeNull()
  })

  it('rejects a list with no links in it, but not an empty list', () => {
    expect(parseImport('[{"title": "No URL"}, 3]')).toBeNull()
    expect(parseImport('[]')).toEqual([])
  })

  it('reads files saved with a byte order mark', () => {
    expect(
      parseImport('\uFEFF[{"url": "https://example.com/a", "title": "A"}]')
    ).toEqual([{ url: 'https://example.com/a', title: 'A', tags: [] }])
  })

  it('reads its own exports back', () => {
    const exported = buildExport([bread], collections, groups)
    expect(parseImport(JSON.stringify(exported))).toEqual(exported)
  })

  it('skips entries without a web URL and cleans up the rest', () => {
    const entries = parseImport(
      JSON.stringify([
        { title: 'No URL' },
        { url: 'mailto:someone@example.com' },
        {
          url: ' example.org/page ',
          tags: ['#Travel', 'travel', 3, '  '],
          createdAt: 'yesterday',
          imageUrl: 'file:///secret.jpg',
          collections: [
            { name: ' Trips ', group: 'Weekend' },
            { name: '' },
            'Recipes',
          ],
        },
      ])
    )

    expect(entries).toEqual([
      {
        url: 'https://example.org/page',
        title: 'https://example.org/page',
        tags: ['Travel', 'travel'],
        collections: [{ name: 'Trips', icon: '', color: '', group: 'Weekend' }],
      },
    ])
  })
})

describe('urlKey', () => {
  it('ignores the case of the host and a trailing slash, not the path', () => {
    expect(urlKey('https://EXAMPLE.com/bread/')).toBe(
      urlKey('https://example.com/bread')
    )
    expect(urlKey('https://example.com/Bread')).not.toBe(
      urlKey('https://example.com/bread')
    )
  })
})
