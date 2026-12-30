import type { SavedLink } from '../types'

/**
 * Plain text listing links to share: the list's title, a blank line, then one `Title (url)` line
 * per link, in the given order. Titles and URLs are user content, used as-is.
 */
export function buildShareText(
  title: string,
  links: readonly Pick<SavedLink, 'title' | 'url'>[]
) {
  const lines = links.map(link => `${link.title} (${link.url})`)
  return [title, '', ...lines].join('\n')
}
