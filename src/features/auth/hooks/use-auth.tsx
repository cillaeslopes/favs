import { createContext, use, useEffect, useState, type ReactNode } from 'react'

import { isAuthAvailable, subscribeToAuth } from '../services/auth'
import type { AuthState } from '../types'

const AuthContext = createContext<AuthState | null>(null)

/**
 * The current account, shared by every screen. The saved session is restored after the splash:
 * `loading` until then.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() =>
    isAuthAvailable() ? { status: 'loading' } : { status: 'unavailable' }
  )

  useEffect(
    () =>
      subscribeToAuth(user =>
        setState(user ? { status: 'signedIn', user } : { status: 'signedOut' })
      ),
    []
  )

  return <AuthContext value={state}>{children}</AuthContext>
}

export function useAuth(): AuthState {
  const context = use(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>.')
  }
  return context
}
