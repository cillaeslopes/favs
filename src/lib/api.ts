import { getFirebaseAuth } from './firebase'

/** Longer than a cold start of the API, shorter than anyone would wait. */
const TIMEOUT_MS = 30_000

/** A request to favs-api that failed. */
export class ApiError extends Error {
  /** `status` is the HTTP status, or null when there was no answer (e.g. no connection). */
  constructor(readonly status: number | null) {
    super(status === null ? 'No answer from the API' : `API error ${status}`)
    this.name = 'ApiError'
  }
}

/** Expo inlines the variable at build time, so it must be read as this literal expression. */
function baseUrl(): string | undefined {
  return process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') || undefined
}

/** The web address of an API path, e.g. for a link to send to someone. */
export function apiUrl(path: string): string {
  return `${baseUrl() ?? ''}${path}`
}

/** Whether this build knows where the API is. */
export function isApiConfigured(): boolean {
  return baseUrl() !== undefined
}

/**
 * Calls favs-api as the signed-in user and resolves with the response's JSON (undefined when it
 * has none). Rejects with an `ApiError`.
 */
export async function apiRequest<T = void>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown
): Promise<T> {
  const url = baseUrl()
  const user = getFirebaseAuth()?.currentUser
  if (!url || !user) {
    throw new ApiError(401)
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    // Firebase renews the token when it's about to expire, which also needs a connection.
    const token = await user.getIdToken()
    const response = await fetch(`${url}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    })
    if (!response.ok) {
      throw new ApiError(response.status)
    }
    const text = await response.text()
    return (text ? JSON.parse(text) : undefined) as T
  } catch (error) {
    throw error instanceof ApiError ? error : new ApiError(null)
  } finally {
    clearTimeout(timeout)
  }
}
