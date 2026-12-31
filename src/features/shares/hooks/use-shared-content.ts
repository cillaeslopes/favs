import { useEffect, useState } from 'react'

import { ApiError } from '@/lib/api'

import { fetchSharedContent } from '../services/shares-api'
import type { SharedContent } from '../types'

export type SharedContentState =
  | { status: 'loading' }
  /** `gone`: the link isn't shared (anymore), as opposed to a request that failed. */
  | { status: 'failed'; gone: boolean }
  | { status: 'ready'; content: SharedContent }

/** Loads what a link shows, each time the screen opens. */
export function useSharedContent(token: string) {
  const [state, setState] = useState<SharedContentState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    async function load() {
      let next: SharedContentState
      try {
        next = { status: 'ready', content: await fetchSharedContent(token) }
      } catch (error) {
        // 400: an address that was cut or changed, so not a link either.
        const gone =
          error instanceof ApiError &&
          (error.status === 404 || error.status === 400)
        next = { status: 'failed', gone }
      }
      if (current) {
        setState(next)
      }
    }
    void load()
    return () => {
      current = false
    }
  }, [token, attempt])

  function retry() {
    setState({ status: 'loading' })
    setAttempt(count => count + 1)
  }

  return { state, retry }
}
