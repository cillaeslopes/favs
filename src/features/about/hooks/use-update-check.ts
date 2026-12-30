import { useEffect, useState } from 'react'

import { getInstalledVersion } from '../services/installed-version'
import { fetchLatestVersion, getUpdateStatus } from '../services/latest-version'
import type { AppVersion, LatestVersion } from '../types'

export type UpdateCheck =
  | { state: 'checking' }
  | { state: 'latest' }
  | { state: 'outdated' | 'unknown'; latest: LatestVersion }

/**
 * The installed version, and whether a newer build exists. Checks on mount. A failed check (no
 * connection, missing or malformed `latest.json`) counts as being on the latest version: there's
 * nothing the user could do about it, so it isn't shown as an error.
 */
export function useUpdateCheck(): {
  installed: AppVersion
  check: UpdateCheck
} {
  const [installed] = useState(getInstalledVersion)
  const [check, setCheck] = useState<UpdateCheck>({ state: 'checking' })

  useEffect(() => {
    const controller = new AbortController()
    async function checkForUpdate() {
      try {
        const latest = await fetchLatestVersion(controller.signal)
        if (controller.signal.aborted) {
          return
        }
        const status = getUpdateStatus(installed, latest)
        setCheck(
          status === 'latest' ? { state: 'latest' } : { state: status, latest }
        )
      } catch {
        if (!controller.signal.aborted) {
          setCheck({ state: 'latest' })
        }
      }
    }
    checkForUpdate()
    return () => controller.abort()
  }, [installed])

  return { installed, check }
}
