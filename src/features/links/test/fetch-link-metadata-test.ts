import {
  fetchLinkMetadata,
  METADATA_TIMEOUT_MS,
} from '../services/fetch-link-metadata'

const url = 'https://example.com/post'

function mockFetch(body: string, init: ResponseInit = {}) {
  return jest.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(body, {
      headers: { 'content-type': 'text/html; charset=utf-8' },
      ...init,
    })
  )
}

describe('fetchLinkMetadata', () => {
  afterEach(() => {
    jest.restoreAllMocks()
    jest.useRealTimers()
  })

  it('reads the title and image of an HTML page', async () => {
    const fetch = mockFetch(
      '<head><title>Hello</title><meta property="og:image" content="/i.png"></head>'
    )

    await expect(fetchLinkMetadata(url)).resolves.toEqual({
      title: 'Hello',
      imageUrl: 'https://example.com/i.png',
    })
    expect(fetch).toHaveBeenCalledWith(
      url,
      expect.objectContaining({ signal: expect.anything() })
    )
  })

  it('uses a direct image link as its own preview', async () => {
    mockFetch('', { headers: { 'content-type': 'image/jpeg' } })

    await expect(fetchLinkMetadata(url)).resolves.toEqual({ imageUrl: url })
  })

  it('returns nothing for other content types', async () => {
    mockFetch('%PDF', { headers: { 'content-type': 'application/pdf' } })

    await expect(fetchLinkMetadata(url)).resolves.toEqual({})
  })

  it('rejects on HTTP errors', async () => {
    mockFetch('Not found', { status: 404 })

    await expect(fetchLinkMetadata(url)).rejects.toThrow('404')
  })

  it('aborts the request when the caller aborts or the timeout passes', async () => {
    jest.useFakeTimers()
    const signals: AbortSignal[] = []
    jest.spyOn(globalThis, 'fetch').mockImplementation((_input, init) => {
      const signal = init?.signal
      if (signal) {
        signals.push(signal)
      }
      return new Promise((_resolve, reject) =>
        signal?.addEventListener('abort', () => reject(new Error('aborted')))
      )
    })

    const caller = new AbortController()
    const byCaller = fetchLinkMetadata(url, caller.signal)
    caller.abort()
    await expect(byCaller).rejects.toThrow('aborted')

    const byTimeout = fetchLinkMetadata(url)
    jest.advanceTimersByTime(METADATA_TIMEOUT_MS)
    await expect(byTimeout).rejects.toThrow('aborted')

    expect(signals.every(signal => signal.aborted)).toBe(true)
  })
})
