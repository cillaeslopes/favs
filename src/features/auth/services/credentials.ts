import type { CredentialsErrors } from '../types'

/** Firebase rejects shorter passwords (`auth/weak-password`). */
export const MIN_PASSWORD_LENGTH = 6

// A sanity check, not a full RFC 5322 validator: Firebase has the final word.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** The email as it's sent: surrounding spaces are a typing slip, not part of the address. */
export function normalizeEmail(email: string): string {
  return email.trim()
}

/** What's wrong with the email, if anything (also used alone, for a password reset). */
export function validateEmail(email: string): CredentialsErrors['email'] {
  const normalized = normalizeEmail(email)
  if (!normalized) {
    return 'required'
  }
  if (!EMAIL_PATTERN.test(normalized)) {
    return 'invalid'
  }
  return undefined
}

function validatePassword(password: string): CredentialsErrors['password'] {
  if (!password) {
    return 'required'
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return 'tooShort'
  }
  return undefined
}

/** Checks the form before sending it. Empty object = valid. */
export function validateCredentials(
  email: string,
  password: string
): CredentialsErrors {
  const errors: CredentialsErrors = {}
  const emailError = validateEmail(email)
  const passwordError = validatePassword(password)
  if (emailError) {
    errors.email = emailError
  }
  if (passwordError) {
    errors.password = passwordError
  }
  return errors
}
