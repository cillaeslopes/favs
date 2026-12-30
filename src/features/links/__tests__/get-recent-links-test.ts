import { getRecentLinks } from '../services/get-recent-links'
import type { SavedLink } from '../types'

const link = (id: string, createdAt: string): SavedLink => ({
  id,
  title: id,
  url: `https://example.com/${id}`,
  tags: [],
  createdAt,
})

describe('getRecentLinks', () => {
  const links = [
    link('old', '2026-01-01T00:00:00Z'),
    link('newest', '2026-03-01T00:00:00Z'),
    link('middle', '2026-02-01T00:00:00Z'),
  ]

  it('sorts by creation date, newest first', () => {
    expect(getRecentLinks(links).map(l => l.id)).toEqual([
      'newest',
      'middle',
      'old',
    ])
  })

  it('limits the result', () => {
    expect(getRecentLinks(links, 2).map(l => l.id)).toEqual([
      'newest',
      'middle',
    ])
  })

  it('does not mutate the input', () => {
    getRecentLinks(links)
    expect(links.map(l => l.id)).toEqual(['old', 'newest', 'middle'])
  })
})
