import {
  addTag,
  hasTag,
  matchTags,
  normalizeTag,
  suggestTags,
  tagKey,
  tagUsage,
  TAG_MAX_LENGTH,
} from '../services/tags'
import type { SavedLink } from '../types'

const link = (id: string, tags: string[]): SavedLink => ({
  id,
  title: id,
  url: `https://example.com/${id}`,
  tags,
  createdAt: '2026-11-01T00:00:00Z',
})

describe('normalizeTag', () => {
  it('drops a leading #, surrounding and repeated spaces', () => {
    expect(normalizeTag('  ##weekend   plans ')).toBe('weekend plans')
  })

  it('is null when nothing is left', () => {
    expect(normalizeTag('   ')).toBeNull()
    expect(normalizeTag('#')).toBeNull()
  })

  it('caps the length', () => {
    expect(normalizeTag('x'.repeat(50))).toHaveLength(TAG_MAX_LENGTH)
  })
})

describe('tagKey', () => {
  it('ignores case but keeps accents', () => {
    expect(tagKey('Café')).toBe(tagKey('café'))
    expect(tagKey('Café')).not.toBe(tagKey('cafe'))
  })
})

describe('tagUsage', () => {
  it('counts each tag once per link, most used first, in its most used spelling', () => {
    const usage = tagUsage([
      link('a', ['recipes', 'Baking']),
      link('b', ['Recipes', 'recipes']),
      link('c', ['recipes', 'travel']),
      link('d', ['baking']),
      link('e', ['baking']),
    ])

    expect(usage).toEqual([
      { tag: 'baking', count: 3 },
      { tag: 'recipes', count: 3 },
      { tag: 'travel', count: 1 },
    ])
  })
})

describe('suggestTags', () => {
  const known = [
    { tag: 'design', count: 9 },
    { tag: 'web design', count: 4 },
    { tag: 'dev', count: 3 },
    { tag: 'Café', count: 2 },
    { tag: 'desserts', count: 1 },
  ]

  it('puts tags starting with the query first, then those containing it', () => {
    expect(suggestTags('des', known, [])).toEqual([
      'design',
      'desserts',
      'web design',
    ])
  })

  it('ignores case, accents and a leading #', () => {
    expect(suggestTags(' #CAFE', known, [])).toEqual(['Café'])
  })

  it('leaves out tags already chosen', () => {
    expect(suggestTags('des', known, ['DESIGN'])).toEqual([
      'desserts',
      'web design',
    ])
  })

  it('suggests the most used tags when nothing is typed', () => {
    expect(suggestTags('', known, ['dev'], 3)).toEqual([
      'design',
      'web design',
      'Café',
    ])
  })
})

describe('matchTags', () => {
  const known = [
    { tag: 'web design', count: 4 },
    { tag: 'design', count: 2 },
    { tag: 'travel', count: 1 },
  ]

  it('matches everything for an empty search', () => {
    expect(matchTags('  ', known)).toEqual(known)
  })

  it('puts tags starting with the search before those containing it', () => {
    expect(matchTags('DES', known).map(({ tag }) => tag)).toEqual([
      'design',
      'web design',
    ])
  })
})

describe('hasTag', () => {
  it('ignores case', () => {
    expect(hasTag({ tags: ['Recipes'] }, 'recipes')).toBe(true)
    expect(hasTag({ tags: ['Recipes'] }, 'recipe')).toBe(false)
  })
})

describe('addTag', () => {
  const known = [{ tag: 'Recipes', count: 2 }]

  it("reuses a known tag's spelling", () => {
    expect(addTag([], ' recipes', known)).toEqual(['Recipes'])
  })

  it('ignores empty input and tags already chosen', () => {
    expect(addTag(['Recipes'], 'RECIPES', known)).toEqual(['Recipes'])
    expect(addTag(['Recipes'], '  ', known)).toEqual(['Recipes'])
  })

  it('adds a new tag as typed (normalized)', () => {
    expect(addTag(['Recipes'], '#weekend  plans', known)).toEqual([
      'Recipes',
      'weekend plans',
    ])
  })
})
