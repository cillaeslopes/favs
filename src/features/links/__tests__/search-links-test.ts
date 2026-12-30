import { searchLinks, searchWords } from '../services/search-links'
import type { SavedLink } from '../types'

const link = (id: string, overrides: Partial<SavedLink> = {}): SavedLink => ({
  id,
  title: id,
  url: `https://example.com/${id}`,
  tags: [],
  createdAt: '2026-11-01T00:00:00Z',
  ...overrides,
})

const ids = (links: SavedLink[]) => links.map(({ id }) => id)

describe('searchWords', () => {
  it('splits on spaces, ignoring case and accents', () => {
    expect(searchWords('  Café   DA manhã ')).toEqual(['cafe', 'da', 'manha'])
    expect(searchWords('   ')).toEqual([])
  })
})

describe('searchLinks', () => {
  const links = [
    link('playlist', {
      title: 'A slow morning Playlist',
      url: 'https://open.spotify.com/x',
    }),
    link('bread', {
      title: 'Pão de queijo',
      tags: ['baking'],
      collectionIds: ['c1'],
      createdAt: '2026-11-05T00:00:00Z',
    }),
    link('news', {
      title: 'Morning news',
      url: 'https://www.example.org/news',
    }),
  ]
  const names = new Map([['c1', 'Recipes to try']])

  it('finds words anywhere in the title, ignoring case and accents', () => {
    expect(ids(searchLinks(links, 'PLAY', names))).toEqual(['playlist'])
    expect(ids(searchLinks(links, 'pao', names))).toEqual(['bread'])
  })

  it('searches the domain, tags and collection names too', () => {
    expect(ids(searchLinks(links, 'spotify', names))).toEqual(['playlist'])
    expect(ids(searchLinks(links, 'example.org', names))).toEqual(['news'])
    expect(ids(searchLinks(links, 'bak', names))).toEqual(['bread'])
    expect(ids(searchLinks(links, 'recipes', names))).toEqual(['bread'])
  })

  it('needs every word to match, in any field', () => {
    expect(ids(searchLinks(links, 'morning spotify', names))).toEqual([
      'playlist',
    ])
    expect(ids(searchLinks(links, 'queijo recipes', names))).toEqual(['bread'])
    expect(searchLinks(links, 'morning recipes', names)).toEqual([])
  })

  it('lists matches newest first', () => {
    expect(ids(searchLinks(links, 'o', names))).toEqual([
      'bread',
      'playlist',
      'news',
    ])
  })

  it('matches nothing for a blank search, and ignores unknown collections', () => {
    expect(searchLinks(links, '  ', names)).toEqual([])
    expect(
      searchLinks([link('x', { collectionIds: ['gone'] })], 'gone')
    ).toEqual([])
  })
})
