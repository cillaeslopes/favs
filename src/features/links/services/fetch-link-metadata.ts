import type { LinkMetadata } from '../types'
import { parseLinkMetadata } from './parse-link-metadata'

export const METADATA_TIMEOUT_MS = 10_000

/**
 * Downloads `url` and reads its title and preview image. A direct image link becomes its own
 * preview. Rejects on network errors, non-2xx responses, timeout or when `signal` aborts.
 */
export async function fetchLinkMetadata(
  url: string,
  signal?: AbortSignal
): Promise<LinkMetadata> {
  const controller = new AbortController()
  const abort = () => controller.abort()
  const timeout = setTimeout(abort, METADATA_TIMEOUT_MS)
  if (signal?.aborted) {
    abort()
  }
  signal?.addEventListener('abort', abort)

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8' },
    })
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`)
    }

    const contentType =
      response.headers.get('content-type')?.toLowerCase() ?? ''
    if (contentType.startsWith('image/')) {
      return { imageUrl: url }
    }
    if (contentType && !contentType.includes('html')) {
      return {}
    }

    // Redirects change the page URL: relative image paths resolve against the final one.
    return parseLinkMetadata(await response.text(), response.url || url)
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', abort)
  }
}
