import { ApiError } from '@/lib/api'

import type { AuthErrorCode } from '../types'

/** An auth request that failed, with a reason the UI can explain. */
export class AuthError extends Error {
  readonly code: AuthErrorCode

  constructor(code: AuthErrorCode) {
    super(code)
    this.name = 'AuthError'
    this.code = code
  }
}

// Firebase Auth error codes: https://firebase.google.com/docs/reference/js/auth#autherrorcodes
const FIREBASE_CODES: Record<string, AuthErrorCode> = {
  'auth/invalid-email': 'invalidEmail',
  // With email enumeration protection (on by default), a wrong email or password both give
  // `invalid-credential`; the other two come from projects that turned the protection off.
  'auth/invalid-credential': 'invalidCredentials',
  'auth/user-not-found': 'invalidCredentials',
  'auth/wrong-password': 'invalidCredentials',
  'auth/email-already-in-use': 'emailInUse',
  'auth/weak-password': 'weakPassword',
  'auth/user-disabled': 'userDisabled',
  'auth/too-many-requests': 'tooManyRequests',
  'auth/requires-recent-login': 'requiresRecentLogin',
  'auth/network-request-failed': 'network',
}

/** Turns anything an auth request threw into an `AuthError`. Unknown failures are `unknown`. */
export function toAuthError(error: unknown): AuthError {
  if (error instanceof AuthError) {
    return error
  }
  if (error instanceof ApiError) {
    return new AuthError(error.status === null ? 'network' : 'unknown')
  }
  const code =
    typeof error === 'object' && error !== null && 'code' in error ?
      error.code
    : undefined
  return new AuthError(
    (typeof code === 'string' && FIREBASE_CODES[code]) || 'unknown'
  )
}
