import type { Collection, CollectionGroup } from '@/features/collections'
import type { SavedLink } from '@/features/links'

export type ShareType = 'collection' | 'group'

/** A collection or group of the user. */
export type ShareTarget = { type: ShareType; id: string }

/** One the user shares: anyone with the link can see it. */
export type MyShare = { token: string; type: ShareType; targetId: string }

/** Someone else's collection or group, kept to view only. */
export type SavedShare = {
  token: string
  type: ShareType
  linkCount: number
  /** How it shows in a list. Its id is the token: the original isn't in this account. */
  preview: Collection
}

export type SharesData = { mine: MyShare[]; saved: SavedShare[] }

/** What a link shows: the owner's current data. */
export type SharedContent = {
  type: ShareType
  name: string
  /** Set when it's the user's own: the collection or group. */
  ownedId?: string
  collections: Collection[]
  /** Newest first. `collectionIds` only has the collections above. */
  links: SavedLink[]
}

/** What a copy created in the account. */
export type CopiedShare = {
  group?: CollectionGroup
  collections: Collection[]
  links: SavedLink[]
}
