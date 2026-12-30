import { groupCollections } from '../services/group-collections'
import type { Collection, CollectionGroup } from '../types'

const collection = (
  id: string,
  name: string,
  groupId?: string
): Collection => ({
  id,
  name,
  icon: 'folder',
  color: 'purple',
  createdAt: '2026-11-01T00:00:00Z',
  ...(groupId ? { groupId } : {}),
})

const groups: CollectionGroup[] = [
  { id: 'w', name: 'Work' },
  { id: 'h', name: 'home' },
  { id: 'e', name: 'Empty' },
]

describe('groupCollections', () => {
  it('puts groups A→Z (ignoring case), then the ungrouped, each sorted by name', () => {
    const sections = groupCollections(
      [
        collection('1', 'zines'),
        collection('2', 'Reports', 'w'),
        collection('3', 'Plants', 'h'),
        collection('4', 'Apps'),
        collection('5', 'invoices', 'w'),
      ],
      groups
    )

    expect(
      sections.map(section => [
        section.group?.name,
        section.collections.map(c => c.name),
      ])
    ).toEqual([
      ['home', ['Plants']],
      ['Work', ['invoices', 'Reports']],
      [undefined, ['Apps', 'zines']],
    ])
  })

  it('leaves out groups without collections', () => {
    const sections = groupCollections([collection('1', 'Plants', 'h')], groups)

    expect(sections.map(section => section.key)).toEqual(['group-h'])
  })

  it('treats a collection whose group no longer exists as ungrouped', () => {
    const sections = groupCollections(
      [collection('1', 'Plants', 'gone')],
      groups
    )

    expect(sections).toEqual([
      { key: 'ungrouped', collections: [collection('1', 'Plants', 'gone')] },
    ])
  })

  it('is empty without collections', () => {
    expect(groupCollections([], groups)).toEqual([])
  })
})
