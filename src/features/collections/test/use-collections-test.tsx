import { act, renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'

import {
  CollectionsProvider,
  DuplicateCollectionNameError,
  useCollections,
} from '../hooks/use-collections'
import type { CollectionGroup } from '../types'
import {
  apiRequest,
  failNextRequest,
  savedCollections,
  seedApi,
} from '@/lib/test/fake-api'

const group: CollectionGroup = { id: 'g1', name: 'Weekend' }

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <CollectionsProvider initialData={{ collections: [], groups: [group] }}>
      {children}
    </CollectionsProvider>
  )
}

describe('useCollections', () => {
  beforeEach(() => seedApi({ groups: [group] }))
  afterEach(() => jest.restoreAllMocks())

  it('creates and saves a collection', async () => {
    const { result } = await renderHook(() => useCollections(), {
      wrapper: Wrapper,
    })

    const created = await act(() =>
      result.current.addCollection({
        name: 'Recipes',
        icon: 'utensils',
        color: 'red',
        groupId: 'g1',
      })
    )

    expect(created).toEqual(
      expect.objectContaining({
        name: 'Recipes',
        icon: 'utensils',
        color: 'red',
        groupId: 'g1',
      })
    )
    expect(result.current.collections).toEqual([created])
    expect(savedCollections()).toEqual({
      collections: [created],
      groups: [group],
    })
  })

  it('creates and saves a group', async () => {
    const { result } = await renderHook(() => useCollections(), {
      wrapper: Wrapper,
    })

    const created = await act(() => result.current.addGroup('Work'))

    expect(result.current.groups).toEqual([group, created])
    expect(savedCollections().groups).toEqual([group, created])
  })

  it('hands the next created collection to whoever asked, once', async () => {
    const { result } = await renderHook(() => useCollections(), {
      wrapper: Wrapper,
    })
    const callback = jest.fn()
    await act(async () => result.current.whenNextCreated(callback))

    const first = await act(() =>
      result.current.addCollection({
        name: 'One',
        icon: 'folder',
        color: 'blue',
      })
    )
    await act(() =>
      result.current.addCollection({
        name: 'Two',
        icon: 'folder',
        color: 'blue',
      })
    )

    expect(callback).toHaveBeenCalledTimes(1)
    expect(callback).toHaveBeenCalledWith(first)
  })

  it('forgets the request when cancelled, and keeps it when saving fails', async () => {
    const { result } = await renderHook(() => useCollections(), {
      wrapper: Wrapper,
    })
    const cancelled = jest.fn()
    await act(async () => result.current.whenNextCreated(cancelled))
    await act(async () => result.current.cancelWhenNextCreated())
    await act(() =>
      result.current.addCollection({
        name: 'One',
        icon: 'folder',
        color: 'blue',
      })
    )
    expect(cancelled).not.toHaveBeenCalled()

    const kept = jest.fn()
    await act(async () => result.current.whenNextCreated(kept))
    failNextRequest()
    await act(async () => {
      await expect(
        result.current.addCollection({
          name: 'Two',
          icon: 'folder',
          color: 'blue',
        })
      ).rejects.toThrow('API error')
    })
    expect(kept).not.toHaveBeenCalled()

    await act(() =>
      result.current.addCollection({
        name: 'Two',
        icon: 'folder',
        color: 'blue',
      })
    )
    expect(kept).toHaveBeenCalledTimes(1)
  })

  it('rejects a collection whose name is already used, without asking the API', async () => {
    const { result } = await renderHook(() => useCollections(), {
      wrapper: Wrapper,
    })
    const first = await act(() =>
      result.current.addCollection({
        name: 'Recipes',
        icon: 'folder',
        color: 'blue',
      })
    )
    apiRequest.mockClear()
    const callback = jest.fn()
    await act(async () => result.current.whenNextCreated(callback))

    await act(async () => {
      const attempt = result.current.addCollection({
        name: ' recipes ',
        icon: 'laptop',
        color: 'red',
      })
      await expect(attempt).rejects.toBeInstanceOf(DuplicateCollectionNameError)
    })

    expect(apiRequest).not.toHaveBeenCalled()
    expect(result.current.collections).toEqual([first])
    expect(callback).not.toHaveBeenCalled()
  })

  it('returns the existing group instead of creating one with the same name', async () => {
    const { result } = await renderHook(() => useCollections(), {
      wrapper: Wrapper,
    })

    const found = await act(() => result.current.addGroup('  WEEKEND'))

    expect(found).toBe(group)
    expect(result.current.groups).toEqual([group])
    expect(apiRequest).not.toHaveBeenCalled()
  })

  it('updates a collection in place, keeping its id and date', async () => {
    const { result } = await renderHook(() => useCollections(), {
      wrapper: Wrapper,
    })
    const one = await act(() =>
      result.current.addCollection({
        name: 'One',
        icon: 'folder',
        color: 'blue',
        groupId: 'g1',
      })
    )
    const two = await act(() =>
      result.current.addCollection({
        name: 'Two',
        icon: 'folder',
        color: 'blue',
      })
    )

    const updated = await act(() =>
      result.current.updateCollection(one.id, {
        name: 'Uno',
        icon: 'laptop',
        color: 'red',
      })
    )

    expect(updated).toEqual({
      id: one.id,
      name: 'Uno',
      icon: 'laptop',
      color: 'red',
      createdAt: one.createdAt,
    })
    expect(result.current.collections).toEqual([updated, two])
    expect(savedCollections().collections).toEqual([updated, two])
  })

  it("rejects another collection's name, but not a change of case to its own", async () => {
    const { result } = await renderHook(() => useCollections(), {
      wrapper: Wrapper,
    })
    const one = await act(() =>
      result.current.addCollection({
        name: 'One',
        icon: 'folder',
        color: 'blue',
      })
    )
    await act(() =>
      result.current.addCollection({
        name: 'Two',
        icon: 'folder',
        color: 'blue',
      })
    )

    await act(async () => {
      await expect(
        result.current.updateCollection(one.id, {
          name: ' two',
          icon: 'folder',
          color: 'blue',
        })
      ).rejects.toBeInstanceOf(DuplicateCollectionNameError)
    })
    const renamed = await act(() =>
      result.current.updateCollection(one.id, {
        name: 'ONE',
        icon: 'folder',
        color: 'blue',
      })
    )

    expect(renamed.name).toBe('ONE')
  })

  it('deletes collections and keeps the rest', async () => {
    const { result } = await renderHook(() => useCollections(), {
      wrapper: Wrapper,
    })
    const one = await act(() =>
      result.current.addCollection({
        name: 'One',
        icon: 'folder',
        color: 'blue',
      })
    )
    const two = await act(() =>
      result.current.addCollection({
        name: 'Two',
        icon: 'folder',
        color: 'blue',
      })
    )

    await act(() => result.current.deleteCollections([one.id]))

    expect(result.current.collections).toEqual([two])
    expect(savedCollections()).toEqual({
      collections: [two],
      groups: [group],
    })
  })

  it('moves collections into a group and out of any group', async () => {
    const { result } = await renderHook(() => useCollections(), {
      wrapper: Wrapper,
    })
    const one = await act(() =>
      result.current.addCollection({
        name: 'One',
        icon: 'folder',
        color: 'blue',
      })
    )
    const two = await act(() =>
      result.current.addCollection({
        name: 'Two',
        icon: 'folder',
        color: 'blue',
        groupId: 'g1',
      })
    )

    await act(() => result.current.moveToGroup([one.id], 'g1'))
    expect(result.current.collections.map(({ groupId }) => groupId)).toEqual([
      'g1',
      'g1',
    ])

    await act(() => result.current.moveToGroup([one.id, two.id], undefined))
    expect(result.current.collections).toEqual([
      { ...one },
      {
        id: two.id,
        name: 'Two',
        icon: 'folder',
        color: 'blue',
        createdAt: two.createdAt,
      },
    ])
    expect(savedCollections().collections).toEqual(result.current.collections)
  })

  it('keeps a group created just before moving collections into it', async () => {
    const { result } = await renderHook(() => useCollections(), {
      wrapper: Wrapper,
    })
    const one = await act(() =>
      result.current.addCollection({
        name: 'One',
        icon: 'folder',
        color: 'blue',
      })
    )

    // Both in one callback, as the group picker does: the second must see the first.
    const { addGroup, moveToGroup } = result.current
    const work = await act(async () => {
      const created = await addGroup('Work')
      await moveToGroup([one.id], created.id)
      return created
    })

    expect(result.current.groups).toEqual([group, work])
    expect(savedCollections()).toEqual({
      collections: [{ ...one, groupId: work.id }],
      groups: [group, work],
    })
  })

  it('changes nothing when saving fails', async () => {
    failNextRequest()
    const { result } = await renderHook(() => useCollections(), {
      wrapper: Wrapper,
    })

    await act(async () => {
      await expect(result.current.addGroup('Work')).rejects.toThrow('API error')
    })

    expect(result.current.groups).toEqual([group])
  })

  it('explains a name taken on another phone, which only the API knows', async () => {
    seedApi({ collections: [{ id: 'c9', name: 'Recipes' }] as never })
    const { result } = await renderHook(() => useCollections(), {
      wrapper: Wrapper,
    })

    await act(async () => {
      await expect(
        result.current.addCollection({
          name: 'recipes',
          icon: 'folder',
          color: 'blue',
        })
      ).rejects.toBeInstanceOf(DuplicateCollectionNameError)
    })
  })
})
