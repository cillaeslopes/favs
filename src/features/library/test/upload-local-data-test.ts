import AsyncStorage from '@react-native-async-storage/async-storage'

import { apiRequest } from '@/lib/test/fake-api'
import { palette } from '@/theme'

import { accountId } from '../services/account-id'
import {
  NOT_UPLOADED_STORAGE_KEY,
  uploadLocalData,
} from '../services/upload-local-data'

const mockDeleteDirectory = jest.fn()
jest.mock('expo-file-system', () => ({
  Paths: { document: 'file:///documents' },
  Directory: class {
    exists = true
    delete = mockDeleteDirectory
  },
}))

const LINKS = 'favs.links'
const COLLECTIONS = 'favs.collections'

const bread = {
  id: 'l1',
  title: 'Bread',
  url: 'https://example.com/bread',
  imageUrl: 'https://example.com/bread.jpg',
  placeholderColor: palette.purple,
  collectionIds: ['c1'],
  tags: ['baking'],
  createdAt: '2026-11-20T09:00:00.000Z',
}
const photo = {
  id: 'l2',
  title: 'With a photo',
  url: 'https://example.com/photo',
  imageUrl: 'file:///documents/link-images/a.jpg',
  tags: [],
  createdAt: '2026-11-21T09:00:00.000Z',
}
const recipes = {
  id: 'c1',
  name: 'Recipes',
  icon: 'utensils',
  color: 'red',
  groupId: 'g1',
  createdAt: '2026-11-01T09:00:00.000Z',
}
const weekend = { id: 'g1', name: 'Weekend' }

const id = {
  bread: accountId('u1', 'link', 'l1'),
  photo: accountId('u1', 'link', 'l2'),
  recipes: accountId('u1', 'collection', 'c1'),
  weekend: accountId('u1', 'group', 'g1'),
}

async function store(links: unknown[], collections = [recipes]) {
  await AsyncStorage.setItem(LINKS, JSON.stringify({ version: 1, links }))
  await AsyncStorage.setItem(
    COLLECTIONS,
    JSON.stringify({ version: 1, collections, groups: [weekend] })
  )
}

const answer = (fields = {}) => ({
  links: [],
  replacedIds: {},
  rejected: [],
  ...fields,
})
const sent = () => apiRequest.mock.calls.map(([, , body]) => body)

describe('uploadLocalData', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
    apiRequest.mockReset()
    apiRequest.mockResolvedValue(answer())
  })

  it('does nothing when an older version left nothing', async () => {
    const onStart = jest.fn()

    await expect(uploadLocalData('u1', onStart)).resolves.toBe(0)

    expect(apiRequest).not.toHaveBeenCalled()
    expect(onStart).not.toHaveBeenCalled()
  })

  it('sends everything, then clears it from the phone', async () => {
    await store([bread, photo])

    await expect(uploadLocalData('u1')).resolves.toBe(0)

    expect(sent()).toEqual([
      {
        groups: { created: [{ id: id.weekend, name: 'Weekend' }] },
        collections: {
          created: [{ ...recipes, id: id.recipes, groupId: id.weekend }],
        },
      },
      {
        links: {
          created: [
            { ...bread, id: id.bread, collectionIds: [id.recipes] },
            {
              id: id.photo,
              title: 'With a photo',
              url: 'https://example.com/photo',
              // No photo, and the star keeps the color the user knows.
              placeholderColor: expect.stringMatching(/^#[0-9A-F]{6}$/),
              collectionIds: [],
              tags: [],
              createdAt: photo.createdAt,
            },
          ],
          changed: [],
        },
      },
    ])
    expect(await AsyncStorage.getItem(LINKS)).toBeNull()
    expect(await AsyncStorage.getItem(COLLECTIONS)).toBeNull()
    expect(mockDeleteDirectory).toHaveBeenCalled()
  })

  it('keeps everything on the phone when a request fails, and sends the same ids again', async () => {
    await store([bread])
    apiRequest.mockResolvedValueOnce(answer())
    apiRequest.mockRejectedValueOnce(new Error('offline'))

    await expect(uploadLocalData('u1')).rejects.toThrow('offline')
    expect(await AsyncStorage.getItem(LINKS)).not.toBeNull()
    expect(await AsyncStorage.getItem(COLLECTIONS)).not.toBeNull()
    expect(mockDeleteDirectory).not.toHaveBeenCalled()

    const firstTry = sent()
    apiRequest.mockClear()
    // The answer got lost, but the API had saved the link.
    apiRequest.mockResolvedValueOnce(
      answer({ links: [{ ...bread, id: id.bread, collectionIds: [] }] })
    )
    await uploadLocalData('u1')
    expect(sent()).toEqual(firstTry)
  })

  it("joins the account's collection with the same name and link with the same URL", async () => {
    await store([{ ...bread, url: 'https://EXAMPLE.com/bread/' }])
    apiRequest.mockResolvedValueOnce(
      answer({
        links: [
          {
            ...bread,
            id: 'a1',
            tags: ['Baking', 'home'],
            collectionIds: ['x'],
          },
        ],
        replacedIds: { [id.recipes]: 'theirs' },
      })
    )

    await uploadLocalData('u1')

    expect(sent()[1]).toEqual({
      links: {
        created: [],
        changed: [
          {
            id: 'a1',
            tags: ['Baking', 'home'],
            collectionIds: ['x', 'theirs'],
          },
        ],
      },
    })
  })

  it('keeps what the API refuses on the phone, and says how much', async () => {
    await store([bread, photo])
    apiRequest.mockResolvedValueOnce(answer())
    apiRequest.mockResolvedValueOnce(answer({ rejected: [{ id: id.photo }] }))

    await expect(uploadLocalData('u1')).resolves.toBe(1)

    const kept = await AsyncStorage.getItem(NOT_UPLOADED_STORAGE_KEY)
    expect(JSON.parse(kept ?? '')).toEqual({
      groups: [],
      collections: [],
      links: [photo],
    })
    expect(await AsyncStorage.getItem(LINKS)).toBeNull()
  })

  it("doesn't clear links it can't read", async () => {
    await store([])
    await AsyncStorage.setItem(LINKS, '{not json')

    await uploadLocalData('u1')

    expect(await AsyncStorage.getItem(LINKS)).toBe('{not json')
    expect(await AsyncStorage.getItem(COLLECTIONS)).toBeNull()
  })

  it('sends many links in several requests', async () => {
    await store(
      Array.from({ length: 1001 }, (_, i) => ({
        ...photo,
        id: `l${i}`,
        url: `https://example.com/${i}`,
      }))
    )
    await uploadLocalData('u1')
    expect(apiRequest).toHaveBeenCalledTimes(3)
  })
})

describe('accountId', () => {
  it('is a stable ObjectId, different for each user, type and item', () => {
    const ids = [
      ...Array.from({ length: 5000 }, (_, i) =>
        accountId('u1', 'link', `mb1x2y-${i}`)
      ),
      accountId('u2', 'link', 'mb1x2y-1'),
      accountId('u1', 'group', 'mb1x2y-1'),
    ]

    expect(ids.every(value => /^[0-9a-f]{24}$/.test(value))).toBe(true)
    expect(new Set(ids).size).toBe(ids.length)
    expect(accountId('u1', 'link', 'mb1x2y-1')).toBe(ids[1])
  })
})
