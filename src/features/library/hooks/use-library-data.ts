import { useEffect, useRef, useState } from 'react'

import { fetchCollections, type CollectionsData } from '@/features/collections'
import { fetchLinks, type SavedLink } from '@/features/links'
import { fetchShares, type SharesData } from '@/features/shares'
import { ApiError } from '@/lib/api'

import { uploadLocalData } from '../services/upload-local-data'

export type LibraryData =
  /** `uploading`: moving what an older version saved on this phone to the account. */
  | { status: 'loading'; uploading: boolean }
  /** `offline`: there was no answer, as opposed to an error from the API. */
  | { status: 'failed'; offline: boolean }
  | {
      status: 'ready'
      links: SavedLink[]
      collections: CollectionsData
      shares: SharesData
    }

export type UseLibraryDataOptions = {
  uid: string
  /** Some items saved on the phone were refused by the API. */
  onNotUploaded: (count: number) => void
}

/**
 * Loads the account's data, after moving to it whatever an older version left on this phone.
 * For one account: remount for another.
 */
export function useLibraryData({ uid, onNotUploaded }: UseLibraryDataOptions) {
  const [data, setData] = useState<LibraryData>({
    status: 'loading',
    uploading: false,
  })
  const mounted = useRef(true)
  // One at a time, even if effects run twice: two uploads at once would race.
  const loading = useRef(false)

  async function load() {
    if (loading.current) {
      return
    }
    loading.current = true
    let next: LibraryData
    try {
      const refused = await uploadLocalData(uid, () => {
        if (mounted.current) {
          setData({ status: 'loading', uploading: true })
        }
      })
      if (refused > 0) {
        onNotUploaded(refused)
      }
      const [links, collections, shares] = await Promise.all([
        fetchLinks(),
        fetchCollections(),
        fetchShares(),
      ])
      next = { status: 'ready', links, collections, shares }
    } catch (error) {
      next = {
        status: 'failed',
        offline: error instanceof ApiError && error.status === null,
      }
    }
    loading.current = false
    if (mounted.current) {
      setData(next)
    }
  }

  function retry() {
    setData({ status: 'loading', uploading: false })
    void load()
  }

  useEffect(() => {
    mounted.current = true
    void load()
    return () => {
      mounted.current = false
    }
    // Once: this is for a single account.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { data, retry }
}
