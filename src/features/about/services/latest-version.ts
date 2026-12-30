import type { AppVersion, LatestVersion, UpdateStatus } from '../types'

/**
 * Where the newest build is described. `npm run release:latest` writes this file from the latest
 * EAS build; it's read from the public repository.
 */
export const LATEST_VERSION_URL =
  'https://raw.githubusercontent.com/cillaeslopes/favs/main/latest.json'

/** Reads `latest.json`'s contents. Anything malformed gives null, never a half-valid version. */
export function parseLatestVersion(value: unknown): LatestVersion | null {
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const { version, build, url } = value as Record<string, unknown>
  if (typeof version !== 'string' || version.trim() === '') {
    return null
  }
  if (typeof build !== 'number' || !Number.isInteger(build) || build < 1) {
    return null
  }
  if (typeof url !== 'string' || !/^https:\/\//i.test(url)) {
    return null
  }
  return { name: version, build, url }
}

/** Fetches the newest build's description. Rejects on network errors or a malformed file. */
export async function fetchLatestVersion(
  signal?: AbortSignal
): Promise<LatestVersion> {
  // GitHub caches the raw file for a few minutes; don't add the device's cache on top.
  const response = await fetch(LATEST_VERSION_URL, {
    signal,
    headers: { 'Cache-Control': 'no-cache' },
  })
  if (!response.ok) {
    throw new Error(`latest.json: HTTP ${response.status}`)
  }
  const latest = parseLatestVersion(await response.json())
  if (!latest) {
    throw new Error('latest.json: malformed')
  }
  return latest
}

/** Compares by build number, which changes on every build (the name only when bumped). */
export function getUpdateStatus(
  installed: AppVersion,
  latest: LatestVersion
): UpdateStatus {
  if (installed.build === null) {
    return 'unknown'
  }
  return latest.build > installed.build ? 'outdated' : 'latest'
}
