import {
  normalizeEmail,
  validateCredentials,
  validateEmail,
} from '../services/credentials'

describe('validateCredentials', () => {
  it('accepts an email and a password of at least 6 characters', () => {
    expect(validateCredentials('ana@example.com', 'secret')).toEqual({})
  })

  it('asks for both fields when they are empty', () => {
    expect(validateCredentials('  ', '')).toEqual({
      email: 'required',
      password: 'required',
    })
  })

  it('rejects something that is not an email address', () => {
    expect(validateCredentials('ana@example', 'secret')).toEqual({
      email: 'invalid',
    })
    expect(validateCredentials('ana example.com', 'secret')).toEqual({
      email: 'invalid',
    })
  })

  it('rejects a password shorter than Firebase allows', () => {
    expect(validateCredentials('ana@example.com', '12345')).toEqual({
      password: 'tooShort',
    })
  })

  it('ignores spaces around the email', () => {
    expect(validateCredentials('  ana@example.com ', 'secret')).toEqual({})
  })
})

describe('validateEmail', () => {
  it('checks only the email', () => {
    expect(validateEmail('ana@example.com')).toBeUndefined()
    expect(validateEmail('')).toBe('required')
    expect(validateEmail('ana')).toBe('invalid')
  })
})

describe('normalizeEmail', () => {
  it('trims spaces and keeps the rest as typed', () => {
    expect(normalizeEmail(' Ana@Example.com ')).toBe('Ana@Example.com')
  })
})
