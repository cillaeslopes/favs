import {
  humanizeIconName,
  normalizeSearchText,
  searchIcons,
} from '../services/icon-search'

describe('humanizeIconName', () => {
  it.each([
    ['folder', 'Folder'],
    ['paw-print', 'Paw print'],
    ['gamepad-2', 'Gamepad 2'],
  ])('%s → %s', (name, words) => {
    expect(humanizeIconName(name)).toBe(words)
  })
})

describe('normalizeSearchText', () => {
  it('ignores case, accents and extra spaces', () => {
    expect(normalizeSearchText('  Coração  Partido ')).toBe('coracao partido')
  })
})

describe('searchIcons', () => {
  const icons = [
    'activity',
    'heart-crack',
    'heart',
    'utensils',
    'folder',
  ] as const
  const labels: Record<string, string> = {
    utensils: 'Comida',
    heart: 'Coração',
  }
  const tags: Record<string, string[]> = {
    activity: ['pulse', 'heart', 'health'],
    heart: ['love', 'like'],
    utensils: ['food', 'eat', 'restaurant'],
  }
  const termsOf = (icon: string) => ({
    names: [labels[icon], humanizeIconName(icon)].filter(
      name => name !== undefined
    ),
    tags: tags[icon] ?? [],
  })

  it('ranks exact and word-start names, then exact tags, then names containing the text', () => {
    expect(searchIcons('heart', icons, termsOf)).toEqual([
      'heart',
      'heart-crack',
      'activity',
    ])
    expect(searchIcons('older', icons, termsOf)).toEqual(['folder'])
  })

  it('matches a word inside the name', () => {
    expect(searchIcons('crack', icons, termsOf)).toEqual(['heart-crack'])
  })

  it('puts an exact tag before a name that merely contains the text', () => {
    const withGlove = ['glove', ...icons] as const
    expect(searchIcons('love', withGlove, termsOf)).toEqual(['heart', 'glove'])
  })

  it('prefers shorter names among equal matches', () => {
    expect(searchIcons('heart', ['heart-crack', 'heart'], termsOf)).toEqual([
      'heart',
      'heart-crack',
    ])
  })

  it('matches tags exactly or by word start, but not inside a word', () => {
    expect(searchIcons('love', icons, termsOf)).toEqual(['heart'])
    expect(searchIcons('restau', icons, termsOf)).toEqual(['utensils'])
    expect(searchIcons('ulse', icons, termsOf)).toEqual([])
  })

  it('matches translated names, without accents', () => {
    expect(searchIcons('coracao', icons, termsOf)).toEqual(['heart'])
    expect(searchIcons('Comida', icons, termsOf)).toEqual(['utensils'])
  })

  it('gives every icon, in order, for an empty search', () => {
    expect(searchIcons('  ', icons, termsOf)).toEqual([...icons])
  })
})
