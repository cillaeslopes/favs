import { mergeCollections } from '../services/merge-collections'
import type { Collection } from '../types'

const now = new Date('2026-11-27T10:00:00Z')
const recipes: Collection = {
  id: 'c1',
  name: 'Recipes',
  icon: 'utensils',
  color: 'red',
  createdAt: '2026-11-01T00:00:00Z',
}
const current = {
  collections: [recipes],
  groups: [{ id: 'g1', name: 'Weekend' }],
}

describe('mergeCollections', () => {
  it('reuses a collection with the same name as it is', () => {
    const merged = mergeCollections(current, [
      { name: ' RECIPES ', icon: 'code', color: 'blue' },
    ])

    expect(merged.data).toBe(current)
    expect(merged.idFor('recipes')).toBe('c1')
  })

  it('creates missing collections with their icon, color and group (found or created)', () => {
    // Files exported before Lucide name icons the Material way: they map to their Lucide match.
    const merged = mergeCollections(
      current,
      [
        {
          name: 'Beaches',
          icon: 'beach_access',
          color: 'ocean',
          group: 'weekend',
        },
        { name: 'Books', icon: 'menu_book', color: 'green', group: 'Reading' },
        { name: 'Novels', icon: 'menu_book', color: 'green', group: 'reading' },
      ],
      now
    )

    const { collections, groups } = merged.data
    expect(groups.map(({ name }) => name)).toEqual(['Weekend', 'Reading'])
    const reading = groups[1]?.id
    expect(collections.slice(1)).toEqual([
      expect.objectContaining({
        name: 'Beaches',
        icon: 'tree-palm',
        // `ocean` was retired: it reads as the closest current color.
        color: 'blue',
        groupId: 'g1',
      }),
      expect.objectContaining({
        name: 'Books',
        icon: 'book-open',
        groupId: reading,
      }),
      expect.objectContaining({ name: 'Novels', groupId: reading }),
    ])
    expect(merged.idFor('books')).toBe(collections[2]?.id)
  })

  it('gives the folder icon to imported collections whose icon is no longer offered', () => {
    const merged = mergeCollections(
      current,
      [
        { name: 'Old', icon: 'eco', color: 'green' },
        { name: 'Removed', icon: 'castle', color: 'blue' },
      ],
      now
    )

    expect(merged.data.collections.slice(1).map(({ icon }) => icon)).toEqual([
      'folder',
      'folder',
    ])
  })

  it('falls back to the default icon and color, and ignores blank names and repeats', () => {
    const merged = mergeCollections(
      current,
      [
        { name: 'Misc', icon: 'not-an-icon', color: 'neon' },
        { name: 'misc' },
        { name: '   ' },
      ],
      now
    )

    expect(merged.data.collections.slice(1)).toEqual([
      expect.objectContaining({
        name: 'Misc',
        icon: 'folder',
        color: 'purple',
      }),
    ])
    expect(merged.data.collections[1]).not.toHaveProperty('groupId')
  })
})
