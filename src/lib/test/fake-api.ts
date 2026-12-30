/**
 * An in-memory favs-api, which replaces `@/lib/api` in every test (see `jest.setup.ts`). It keeps
 * what requests save, follows the API's rules that the app relies on, and starts empty: tests that
 * change existing data call `seedApi` with it.
 */

type Item = { id: string; [field: string]: unknown }
type FakeLink = Item & { tags: string[]; collectionIds: string[]; url: string }
type Data = {
  links: FakeLink[]
  collections: Item[]
  groups: Item[]
}
type SeedLink = { id: string; tags: string[]; url: string }

let data: Data = { links: [], collections: [], groups: [] }
let created = 0

export class ApiError extends Error {
  constructor(readonly status: number | null) {
    super(`API error ${status}`)
    this.name = 'ApiError'
  }
}

export const isApiConfigured = jest.fn(() => true)

export const apiRequest = jest.fn(
  async (method: string, path: string, body?: unknown): Promise<unknown> => {
    // As over the network: what's sent and received are copies, without undefined fields.
    const answer = handle(method, path, copy(body ?? {}) as Body)
    return answer === undefined ? undefined : copy(answer)
  }
)

/** Replaces everything the API has. */
export function seedApi(
  seed: {
    links?: readonly SeedLink[]
    collections?: readonly { id: string }[]
    groups?: readonly { id: string }[]
  } = {}
): void {
  data = {
    links: (seed.links ?? []).map(link => ({
      collectionIds: [],
      ...copy(link),
    })),
    collections: copy([...(seed.collections ?? [])]),
    groups: copy([...(seed.groups ?? [])]),
  }
}

/** The next request fails: with no answer, or with this status. */
export function failNextRequest(status: number | null = null): void {
  apiRequest.mockRejectedValueOnce(new ApiError(status))
}

/** The links the API has, newest first, in the app's shape (no `collectionIds` when empty). */
export function savedLinks() {
  return copy(data.links).map(({ collectionIds, ...link }) => ({
    ...link,
    ...(collectionIds.length > 0 ? { collectionIds } : {}),
  }))
}

/** The collections and groups the API has. */
export function savedCollections() {
  return copy({ collections: data.collections, groups: data.groups })
}

type Body = {
  [field: string]: unknown
  ids: string[]
  tags: string[]
  collectionIds?: string[]
  name: string
}

function handle(method: string, path: string, body: Body): unknown {
  const [, resource, action] = path.split('/')
  const isListed = ({ id }: Item) => body.ids.includes(id)

  switch (`${method} /${resource}`) {
    case 'GET /links':
      return data.links
    case 'GET /collections':
      return data.collections
    case 'GET /groups':
      return data.groups
    case 'DELETE /account':
      return seedApi()
    case 'PATCH /links':
      return patch(data.links, action, body, 'imageUrl')
    case 'PATCH /collections':
      rejectTakenName(body.name, action)
      return patch(data.collections, action, body, 'groupId')
    case 'POST /groups': {
      const group = findByName(data.groups, body.name) ?? create(body)
      data.groups = [...data.groups.filter(({ id }) => id !== group.id), group]
      return group
    }
    case 'POST /tags':
      for (const link of data.links) {
        link.tags = link.tags.filter(
          tag => !body.tags.some(t => t.toLowerCase() === tag.toLowerCase())
        )
      }
      return {}
  }

  switch (`${method} ${path}`) {
    case 'POST /links': {
      const link = create({
        ...body,
        collectionIds: body.collectionIds ?? [],
      }) as FakeLink
      data.links.unshift(link)
      return link
    }
    case 'POST /links/delete':
      data.links = data.links.filter(link => !isListed(link))
      return {}
    case 'POST /links/add-to-collections':
      for (const link of data.links.filter(isListed)) {
        link.collectionIds = [
          ...new Set([...link.collectionIds, ...(body.collectionIds ?? [])]),
        ]
      }
      return {}
    case 'POST /links/import':
      return importLinks(body as unknown as ImportEntry[])
    case 'POST /collections': {
      rejectTakenName(body.name)
      const collection = create(body)
      data.collections.push(collection)
      return collection
    }
    case 'POST /collections/delete':
      data.collections = data.collections.filter(item => !isListed(item))
      for (const link of data.links) {
        link.collectionIds = link.collectionIds.filter(
          id => !body.ids.includes(id)
        )
      }
      return {}
    case 'POST /collections/move':
      for (const { id } of data.collections.filter(isListed)) {
        patch(data.collections, id, { groupId: body.groupId }, 'groupId')
      }
      return {}
  }
  throw new Error(`The fake API has no ${method} ${path}`)
}

type ImportEntry = {
  url: string
  title: string
  tags: string[]
  collections?: { name: string; [field: string]: unknown }[]
}

function importLinks(entries: ImportEntry[]) {
  const fresh = entries.filter(
    ({ url }) => !data.links.some(link => link.url === url)
  )
  for (const { collections = [], ...entry } of fresh) {
    const collectionIds = collections.map(({ group: _group, ...spec }) => {
      const existing = findByName(data.collections, spec.name)
      const collection = existing ?? create(spec)
      if (!existing) {
        data.collections.push(collection)
      }
      return collection.id
    })
    data.links.unshift(create({ ...entry, collectionIds }) as FakeLink)
  }
  return { imported: fresh.length, skipped: entries.length - fresh.length }
}

function create(fields: Record<string, unknown>): Item {
  created += 1
  return withoutNulls({
    id: `new-${created}`,
    // One second apart, so the order by date is the order of creation.
    createdAt: new Date(Date.UTC(2026, 11, 30, 12, 0, created)).toISOString(),
    ...fields,
  })
}

/** Changes the fields sent; a null `clearable` field is removed. */
function patch(
  items: Item[],
  id: string | undefined,
  changes: Record<string, unknown>,
  clearable: string
): Item {
  const index = items.findIndex(item => item.id === id)
  const item = items[index]
  if (!item) {
    throw new ApiError(404)
  }
  const next = { ...item, ...changes }
  if (next[clearable] === null) {
    delete next[clearable]
  }
  items[index] = next
  return next
}

function rejectTakenName(name: string, ownId?: string): void {
  const taken = findByName(data.collections, name)
  if (taken && taken.id !== ownId) {
    throw new ApiError(409)
  }
}

function findByName(items: Item[], name: string): Item | undefined {
  const key = (value: unknown) => String(value).trim().toLowerCase()
  return items.find(item => key(item.name) === key(name))
}

function withoutNulls(item: Item): Item {
  return Object.fromEntries(
    Object.entries(item).filter(([, value]) => value !== null)
  ) as Item
}

function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}
