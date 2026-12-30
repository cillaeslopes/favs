// React Native's URL class isn't WHATWG-compliant (it never throws on invalid input and resolves
// relative URLs naively), so URLs are validated and resolved here with plain string rules.

const HAS_SCHEME = /^[a-z][a-z\d+.-]*:\/\//i
const OTHER_SCHEME = /^[a-z][a-z\d+.-]*:(?!\d)/i

const HOST =
  '(?:localhost|\\d{1,3}(?:\\.\\d{1,3}){3}|' +
  '(?:[a-z\\d\\u00a1-\\uffff](?:[a-z\\d\\u00a1-\\uffff-]{0,61}[a-z\\d\\u00a1-\\uffff])?\\.)+' +
  '[a-z\\u00a1-\\uffff]{2,})'

/** `http(s)://` + optional credentials + host + optional port + optional path/query/hash. */
const WEB_URL = new RegExp(
  `^https?://(?:[^\\s/?#@]+@)?${HOST}(?::\\d{1,5})?(?:[/?#]\\S*)?$`,
  'i'
)

/**
 * Turns what the user typed into an absolute http(s) URL, or null if it isn't a web link.
 * A missing scheme defaults to https (`example.com/a` → `https://example.com/a`).
 */
export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) {
    return null
  }
  // Another scheme (`mailto:`, `tel:`…) isn't a web link. `host:port` is, so a digit may follow.
  if (!HAS_SCHEME.test(trimmed) && OTHER_SCHEME.test(trimmed)) {
    return null
  }
  const candidate = HAS_SCHEME.test(trimmed) ? trimmed : `https://${trimmed}`
  return WEB_URL.test(candidate) ? candidate : null
}

/** Same link: compared by URL, ignoring the case of the scheme and host and a trailing slash. */
export function urlKey(url: string): string {
  const normalized = normalizeUrl(url) ?? url
  return normalized
    .replace(/^([a-z][a-z\d+.-]*:\/\/[^/?#]+)/i, origin => origin.toLowerCase())
    .replace(/\/$/, '')
}

/**
 * Resolves `reference` (absolute, protocol-relative, root-relative or relative) against the
 * absolute http(s) `base`. Returns null for non-web references such as `data:` or `javascript:`.
 */
export function resolveUrl(reference: string, base: string): string | null {
  const ref = reference.trim()
  if (!ref) {
    return null
  }
  if (/^https?:\/\//i.test(ref)) {
    return normalizeUrl(ref)
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(ref)) {
    return null
  }

  const baseMatch = /^(https?:)\/\/([^/?#]+)([^?#]*)/i.exec(base)
  if (!baseMatch) {
    return null
  }
  const [, protocol, host, basePath] = baseMatch

  if (ref.startsWith('//')) {
    return normalizeUrl(`${protocol}${ref}`)
  }

  const [refPath, suffix = ''] = splitSuffix(ref)
  const path =
    refPath.startsWith('/') ? refPath : (
      `${basePath.slice(0, basePath.lastIndexOf('/') + 1) || '/'}${refPath}`
    )

  return normalizeUrl(`${protocol}//${host}${removeDotSegments(path)}${suffix}`)
}

/** Splits `path?query#hash` into the path and the `?query#hash` suffix. */
function splitSuffix(ref: string): [string, string] {
  const index = ref.search(/[?#]/)
  return index === -1 ? [ref, ''] : [ref.slice(0, index), ref.slice(index)]
}

/** Applies `.` and `..` segments: `/a/b/../c/./d` → `/a/c/d`. */
function removeDotSegments(path: string): string {
  const output: string[] = []
  const segments = path.split('/')
  segments.forEach((segment, index) => {
    const isLast = index === segments.length - 1
    if (segment === '..') {
      if (output.length > 1) {
        output.pop()
      }
      if (isLast) {
        output.push('')
      }
    } else if (segment === '.') {
      if (isLast) {
        output.push('')
      }
    } else {
      output.push(segment)
    }
  })
  const joined = output.join('/')
  return joined.startsWith('/') ? joined : `/${joined}`
}
