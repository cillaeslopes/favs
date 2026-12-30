import { AuthError, toAuthError } from '../services/auth-errors';

const firebaseError = (code: string) => Object.assign(new Error(code), { code });

describe('toAuthError', () => {
  it.each([
    ['auth/invalid-email', 'invalidEmail'],
    ['auth/invalid-credential', 'invalidCredentials'],
    ['auth/wrong-password', 'invalidCredentials'],
    ['auth/user-not-found', 'invalidCredentials'],
    ['auth/email-already-in-use', 'emailInUse'],
    ['auth/weak-password', 'weakPassword'],
    ['auth/user-disabled', 'userDisabled'],
    ['auth/too-many-requests', 'tooManyRequests'],
    ['auth/requires-recent-login', 'requiresRecentLogin'],
    ['auth/network-request-failed', 'network'],
  ])('explains %s as %s', (code, expected) => {
    expect(toAuthError(firebaseError(code)).code).toBe(expected);
  });

  it('treats unknown codes and non-Firebase errors as unknown', () => {
    expect(toAuthError(firebaseError('auth/internal-error')).code).toBe('unknown');
    expect(toAuthError(new Error('boom')).code).toBe('unknown');
    expect(toAuthError('boom').code).toBe('unknown');
    expect(toAuthError(null).code).toBe('unknown');
  });

  it('keeps an AuthError as it is', () => {
    const error = new AuthError('unavailable');
    expect(toAuthError(error)).toBe(error);
  });
});
