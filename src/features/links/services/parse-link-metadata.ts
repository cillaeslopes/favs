import type { LinkMetadata } from '../types'
import { resolveUrl } from './normalize-url'

const TITLE_KEYS = ['og:title', 'twitter:title']
const IMAGE_KEYS = [
  'og:image',
  'og:image:secure_url',
  'og:image:url',
  'twitter:image',
  'twitter:image:src',
]

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

/**
 * Extracts the title and preview image of an HTML page: Open Graph first, then Twitter cards,
 * then `<title>`. Relative image URLs are resolved against `pageUrl`. Missing values are omitted.
 */
export function parseLinkMetadata(html: string, pageUrl: string): LinkMetadata {
  // Metadata lives in <head>: skip the body, which can be large.
  const headEnd = html.search(/<\/head\s*>/i)
  const head = headEnd === -1 ? html : html.slice(0, headEnd)
  const meta = readMetaTags(head)

  const titleTag = /<title[^>]*>([\s\S]*?)<\/title\s*>/i.exec(head)?.[1]
  const title = firstNonEmpty([
    ...TITLE_KEYS.map(key => meta.get(key)),
    titleTag,
  ])

  const imageCandidates = IMAGE_KEYS.map(key => meta.get(key)).filter(
    (value): value is string => !!value
  )
  const imageUrl = imageCandidates
    .map(candidate => resolveUrl(decodeEntities(candidate), pageUrl))
    .find((url): url is string => url !== null)

  return {
    ...(title ? { title } : {}),
    ...(imageUrl ? { imageUrl } : {}),
  }
}

/** Maps each `<meta property|name="…" content="…">` key (lowercased) to its first content. */
function readMetaTags(html: string): Map<string, string> {
  const tags = new Map<string, string>()
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = readAttributes(tag)
    const key = (
      attributes.get('property') ?? attributes.get('name')
    )?.toLowerCase()
    const content = attributes.get('content')
    if (key && content !== undefined && !tags.has(key)) {
      tags.set(key, content)
    }
  }
  return tags
}

function readAttributes(tag: string): Map<string, string> {
  const attributes = new Map<string, string>()
  const pattern = /([^\s=/<>"']+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g
  for (const match of tag.matchAll(pattern)) {
    attributes.set(
      match[1].toLowerCase(),
      match[2] ?? match[3] ?? match[4] ?? ''
    )
  }
  return attributes
}

function firstNonEmpty(values: (string | undefined)[]): string | undefined {
  for (const value of values) {
    const clean =
      value === undefined ? '' : (
        decodeEntities(value).replace(/\s+/g, ' ').trim()
      )
    if (clean) {
      return clean
    }
  }
  return undefined
}

function decodeEntities(text: string): string {
  return text.replace(
    /&(#x[\da-f]+|#\d+|[a-z]+);/gi,
    (entity, code: string) => {
      if (code[0] === '#') {
        const point =
          code[1].toLowerCase() === 'x' ?
            parseInt(code.slice(2), 16)
          : parseInt(code.slice(1), 10)
        return point > 0 && point <= 0x10ffff ?
            String.fromCodePoint(point)
          : entity
      }
      return NAMED_ENTITIES[code.toLowerCase()] ?? entity
    }
  )
}
