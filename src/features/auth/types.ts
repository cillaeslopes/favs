/** The signed-in account, as the app sees it (only what it shows or needs). */
export type AuthUser = {
  uid: string;
  email: string | null;
};

/**
 * `unavailable`: Firebase isn't configured in this build (missing `EXPO_PUBLIC_FIREBASE_*`).
 * `loading`: the saved session is still being restored.
 */
export type AuthState =
  | { status: 'unavailable' }
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: AuthUser };

/** Why an auth request failed, in terms the account screen can explain. */
export type AuthErrorCode =
  | 'invalidEmail'
  | 'invalidCredentials'
  | 'emailInUse'
  | 'weakPassword'
  | 'userDisabled'
  | 'tooManyRequests'
  | 'requiresRecentLogin'
  | 'network'
  | 'unavailable'
  | 'unknown';

/** What a field in the account form can be wrong about, before anything is sent. */
export type CredentialsErrors = {
  email?: 'required' | 'invalid';
  password?: 'required' | 'tooShort';
};

/** `signIn` for an existing account, `signUp` to create one. */
export type AuthMode = 'signIn' | 'signUp';
