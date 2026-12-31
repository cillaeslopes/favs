import { createContext, use, useState, type ReactNode } from 'react'

import { useCollections } from '@/features/collections'
import { useLinks } from '@/features/links'

import * as api from '../services/shares-api'
import type { MyShare, SavedShare, SharesData, ShareTarget } from '../types'

/** Every action saves to the API first and rejects if that fails, changing nothing. */
type SharesContextValue = {
  /** The user's collections and groups that anyone with the link can see. */
  mine: MyShare[]
  /** Other people's, kept to view only. */
  saved: SavedShare[]
  /** Makes it visible to anyone with the link, and returns the share. */
  share: (target: ShareTarget) => Promise<MyShare>
  /** The link stops working, also for those who saved it. */
  stopSharing: (token: string) => Promise<void>
  save: (token: string) => Promise<void>
  unsave: (token: string) => Promise<void>
  /** Copies it into the account and returns the new collection or group. */
  copy: (token: string) => Promise<ShareTarget>
}

const SharesContext = createContext<SharesContextValue | null>(null)

export type SharesProviderProps = {
  children: ReactNode
  /** The account's shares, already loaded from the API. */
  initialData: SharesData
}

/** What the account shares and what it keeps from others. Goes inside the links' provider. */
export function SharesProvider({ children, initialData }: SharesProviderProps) {
  const { addCopiedCollections } = useCollections()
  const { addCopiedLinks } = useLinks()
  const [mine, setMine] = useState(initialData.mine)
  const [saved, setSaved] = useState(initialData.saved)

  async function share(target: ShareTarget) {
    const created = await api.createShare(target)
    setMine(current => [
      ...current.filter(({ token }) => token !== created.token),
      created,
    ])
    return created
  }

  async function stopSharing(token: string) {
    await api.deleteShare(token)
    setMine(current => current.filter(item => item.token !== token))
  }

  async function save(token: string) {
    const share = await api.saveShare(token)
    setSaved(current => [
      ...current.filter(item => item.token !== token),
      share,
    ])
  }

  async function unsave(token: string) {
    await api.unsaveShare(token)
    setSaved(current => current.filter(item => item.token !== token))
  }

  async function copy(token: string): Promise<ShareTarget> {
    const { group, collections, links } = await api.copyShare(token)
    addCopiedCollections(collections, group)
    addCopiedLinks(links)
    return group ?
        { type: 'group', id: group.id }
      : { type: 'collection', id: collections[0].id }
  }

  return (
    <SharesContext
      value={{ mine, saved, share, stopSharing, save, unsave, copy }}
    >
      {children}
    </SharesContext>
  )
}

export function useShares(): SharesContextValue {
  const context = use(SharesContext)
  if (!context) {
    throw new Error('useShares must be used inside <SharesProvider>.')
  }
  return context
}
