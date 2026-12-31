import { ApiError, apiRequest, apiUrl, isApiConfigured } from '../api'
import { getFirebaseAuth } from '../firebase'

jest.unmock('@/lib/api')
jest.mock('../firebase', () => ({ getFirebaseAuth: jest.fn() }))

const signedIn = (getIdToken = async () => 'token') =>
  jest
    .mocked(getFirebaseAuth)
    .mockReturnValue({ currentUser: { getIdToken } } as never)

const answer = (body: string | null, status = 200) =>
  jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(new Response(body, { status }))

describe('apiRequest', () => {
  beforeEach(() => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com/'
    signedIn()
  })
  afterEach(() => {
    delete process.env.EXPO_PUBLIC_API_URL
    jest.restoreAllMocks()
  })

  it("sends the body and the user's token, and returns the JSON", async () => {
    const fetch = answer('{"id":"1"}', 201)

    await expect(apiRequest('POST', '/links', { a: 1 })).resolves.toEqual({
      id: '1',
    })
    expect(fetch).toHaveBeenCalledWith(
      'https://api.example.com/links',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Authorization': 'Bearer token',
          'Content-Type': 'application/json',
        },
        body: '{"a":1}',
      })
    )
  })

  it('gives the web address of a path', () => {
    expect(apiUrl('/s/abc')).toBe('https://api.example.com/s/abc')
  })

  it('resolves with undefined when the answer has no content', async () => {
    answer(null, 204)
    await expect(apiRequest('DELETE', '/account')).resolves.toBeUndefined()
  })

  it('rejects with the status of an error', async () => {
    answer('{"message":"taken"}', 409)
    await expect(apiRequest('GET', '/links')).rejects.toEqual(new ApiError(409))
  })

  it('has no status without a connection, also when renewing the token', async () => {
    const fetch = jest
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new TypeError('Network request failed'))
    await expect(apiRequest('GET', '/links')).rejects.toMatchObject({
      status: null,
    })

    fetch.mockClear()
    signedIn(async () => {
      throw new Error('auth/network-request-failed')
    })
    await expect(apiRequest('GET', '/links')).rejects.toMatchObject({
      status: null,
    })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('needs an address and someone signed in', async () => {
    const fetch = answer('[]')
    jest.mocked(getFirebaseAuth).mockReturnValue(null)
    await expect(apiRequest('GET', '/links')).rejects.toMatchObject({
      status: 401,
    })

    signedIn()
    expect(isApiConfigured()).toBe(true)
    delete process.env.EXPO_PUBLIC_API_URL
    expect(isApiConfigured()).toBe(false)
    await expect(apiRequest('GET', '/links')).rejects.toBeInstanceOf(ApiError)
    expect(fetch).not.toHaveBeenCalled()
  })
})
