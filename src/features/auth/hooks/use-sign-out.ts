import { useRef, useState } from 'react'

import { signOut as signOutRequest } from '../services/auth'

/** Signs out, one request at a time. `signOut` resolves to whether it worked. */
export function useSignOut() {
  const [signingOut, setSigningOut] = useState(false)
  const busyNow = useRef(false)

  async function signOut(): Promise<boolean> {
    if (busyNow.current) {
      return false
    }
    busyNow.current = true
    setSigningOut(true)
    try {
      await signOutRequest()
      return true
    } catch {
      return false
    } finally {
      busyNow.current = false
      setSigningOut(false)
    }
  }

  return { signingOut, signOut }
}
