import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from 'firebase/auth'

import { apiRequest, isApiConfigured } from '@/lib/api'
import { getFirebaseAuth } from '@/lib/firebase'

import type { AuthUser } from '../types'
import { AuthError, toAuthError } from './auth-errors'
import { normalizeEmail } from './credentials'

/** Whether this build knows its Firebase project and API, so accounts can be used at all. */
export function isAuthAvailable(): boolean {
  return getFirebaseAuth() !== null && isApiConfigured()
}

function requireAuth(): Auth {
  const auth = getFirebaseAuth()
  if (!auth) {
    throw new AuthError('unavailable')
  }
  return auth
}

function toAuthUser(user: User): AuthUser {
  return { uid: user.uid, email: user.email }
}

/** Runs a Firebase call and turns whatever it throws into an `AuthError`. */
async function run<T>(request: (auth: Auth) => Promise<T>): Promise<T> {
  try {
    return await request(requireAuth())
  } catch (error) {
    throw toAuthError(error)
  }
}

export function signIn(email: string, password: string): Promise<AuthUser> {
  return run(async auth => {
    const { user } = await signInWithEmailAndPassword(
      auth,
      normalizeEmail(email),
      password
    )
    return toAuthUser(user)
  })
}

/** Creates the account and signs in with it. */
export function signUp(email: string, password: string): Promise<AuthUser> {
  return run(async auth => {
    const { user } = await createUserWithEmailAndPassword(
      auth,
      normalizeEmail(email),
      password
    )
    return toAuthUser(user)
  })
}

export function signOut(): Promise<void> {
  return run(auth => firebaseSignOut(auth))
}

/**
 * Emails a link to choose a new password, written in `language` (an app language tag). With
 * email enumeration protection it succeeds whether or not the account exists.
 */
export function sendPasswordReset(
  email: string,
  language: string
): Promise<void> {
  return run(auth => {
    auth.languageCode = language
    return sendPasswordResetEmail(auth, normalizeEmail(email))
  })
}

/**
 * Deletes the signed-in account for good, with its data. Firebase only deletes an account that
 * signed in recently, so the password is checked again first (a wrong one rejects with
 * `invalidCredentials`). Signed out, rejects with `unknown`.
 */
export function deleteAccount(password: string): Promise<void> {
  return run(async auth => {
    const user = auth.currentUser
    if (!user?.email) {
      throw new AuthError('unknown')
    }
    await reauthenticateWithCredential(
      user,
      EmailAuthProvider.credential(user.email, password)
    )
    // The data first: once the account is gone, nobody can ask the API for it.
    await apiRequest('DELETE', '/account')
    await deleteUser(user)
  })
}

/**
 * Calls `listener` with the current account (null = signed out) once the saved session is
 * restored, and again whenever it changes. Returns the unsubscribe function. Without Firebase,
 * does nothing.
 */
export function subscribeToAuth(
  listener: (user: AuthUser | null) => void
): () => void {
  const auth = getFirebaseAuth()
  if (!auth) {
    return () => {}
  }
  return onAuthStateChanged(auth, user =>
    listener(user ? toAuthUser(user) : null)
  )
}
