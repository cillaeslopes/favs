import { useRef, useState } from 'react'

import { sendPasswordReset, signIn, signUp } from '../services/auth'
import { toAuthError } from '../services/auth-errors'
import { validateCredentials, validateEmail } from '../services/credentials'
import type { AuthErrorCode, AuthMode, CredentialsErrors } from '../types'

export type UseAccountFormOptions = {
  /** Language of the password reset email (an app language tag). */
  language: string
}

/**
 * State and behavior of the sign-in / sign-up form.
 *
 * - Fields are checked when the form is sent; a field's error clears as soon as it's edited.
 * - A failed request keeps what was typed and says why (`requestError`).
 * - Signing in or up needs nothing else here: the account screen follows `useAuth`.
 * - "Forgot password" sends a reset link to the typed email, which only needs to be valid.
 */
export function useAccountForm({ language }: UseAccountFormOptions) {
  const [mode, setMode] = useState<AuthMode>('signIn')
  const [email, setEmailValue] = useState('')
  const [password, setPasswordValue] = useState('')
  const [errors, setErrors] = useState<CredentialsErrors>({})
  const [requestError, setRequestError] = useState<AuthErrorCode | null>(null)
  const [busy, setBusy] = useState(false)
  const [resetSentTo, setResetSentTo] = useState<string | null>(null)
  // State updates after a render: the ref also blocks a second tap that lands before it.
  const busyNow = useRef(false)

  function setEmail(value: string) {
    setEmailValue(value)
    setErrors(({ email: _, ...rest }) => rest)
    setRequestError(null)
  }

  function setPassword(value: string) {
    setPasswordValue(value)
    setErrors(({ password: _, ...rest }) => rest)
    setRequestError(null)
  }

  function toggleMode() {
    setMode(current => (current === 'signIn' ? 'signUp' : 'signIn'))
    setErrors({})
    setRequestError(null)
    setResetSentTo(null)
  }

  /** Runs one request at a time; returns whether it succeeded. */
  async function request(send: () => Promise<unknown>): Promise<boolean> {
    if (busyNow.current) {
      return false
    }
    busyNow.current = true
    setBusy(true)
    setRequestError(null)
    try {
      await send()
      return true
    } catch (error) {
      setRequestError(toAuthError(error).code)
      return false
    } finally {
      busyNow.current = false
      setBusy(false)
    }
  }

  async function submit(): Promise<boolean> {
    const found = validateCredentials(email, password)
    setErrors(found)
    if (found.email || found.password) {
      return false
    }
    setResetSentTo(null)
    return request(() => (mode === 'signIn' ? signIn : signUp)(email, password))
  }

  async function resetPassword(): Promise<boolean> {
    const emailError = validateEmail(email)
    setErrors(emailError ? { email: emailError } : {})
    if (emailError) {
      return false
    }
    const sent = await request(() => sendPasswordReset(email, language))
    if (sent) {
      setResetSentTo(email.trim())
    }
    return sent
  }

  return {
    mode,
    email,
    password,
    errors,
    requestError,
    busy,
    /** The address a reset link was just sent to, to confirm it on screen. */
    resetSentTo,
    setEmail,
    setPassword,
    toggleMode,
    submit,
    resetPassword,
  }
}
