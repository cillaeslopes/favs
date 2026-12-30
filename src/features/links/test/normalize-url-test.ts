import { normalizeUrl, resolveUrl, urlKey } from '../services/normalize-url'

describe('normalizeUrl', () => {
  it.each([
    ['https://example.com/a?b=1#c', 'https://example.com/a?b=1#c'],
    ['http://example.com', 'http://example.com'],
    ['  example.com/path  ', 'https://example.com/path'],
    ['www.youtube.com/watch?v=abc', 'https://www.youtube.com/watch?v=abc'],
    ['localhost:8081', 'https://localhost:8081'],
    ['https://192.168.0.10:3000/x', 'https://192.168.0.10:3000/x'],
    ['https://café.com.br', 'https://café.com.br'],
  ])('accepts %p', (input, expected) => {
    expect(normalizeUrl(input)).toBe(expected)
  })

  it.each([
    '',
    '   ',
    'hello',
    'not a link',
    'mailto:me@example.com',
    'tel:+5511999999999',
    'ftp://example.com',
    'https://',
  ])('rejects %p', input => {
    expect(normalizeUrl(input)).toBeNull()
  })
})

describe('resolveUrl', () => {
  const base = 'https://example.com/blog/post/index.html?x=1#top'

  it.each([
    ['https://cdn.example.com/a.png', 'https://cdn.example.com/a.png'],
    ['//cdn.example.com/a.png', 'https://cdn.example.com/a.png'],
    ['/img/a.png', 'https://example.com/img/a.png'],
    ['a.png', 'https://example.com/blog/post/a.png'],
    ['./a.png?w=200', 'https://example.com/blog/post/a.png?w=200'],
    ['../a.png', 'https://example.com/blog/a.png'],
    ['../../../../a.png', 'https://example.com/a.png'],
  ])('resolves %p', (reference, expected) => {
    expect(resolveUrl(reference, base)).toBe(expected)
  })

  it('resolves against a host without a path', () => {
    expect(resolveUrl('a.png', 'https://example.com')).toBe(
      'https://example.com/a.png'
    )
  })

  it.each(['', 'data:image/png;base64,AAAA', 'javascript:alert(1)'])(
    'rejects %p',
    reference => {
      expect(resolveUrl(reference, base)).toBeNull()
    }
  )
})

describe('urlKey', () => {
  it('ignores the case of the host and a trailing slash, not the path', () => {
    expect(urlKey('https://EXAMPLE.com/bread/')).toBe(
      urlKey('https://example.com/bread')
    )
    expect(urlKey('https://example.com/Bread')).not.toBe(
      urlKey('https://example.com/bread')
    )
  })
})
