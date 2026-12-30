const VARIABLES = {
  EXPO_PUBLIC_FIREBASE_API_KEY: 'key',
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'favs.firebaseapp.com',
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'favs',
  EXPO_PUBLIC_FIREBASE_APP_ID: '1:123:android:abc',
}

jest.mock('firebase/app', () => ({
  initializeApp: jest.fn(() => ({ name: 'app' })),
}))
jest.mock('firebase/auth', () => ({
  initializeAuth: jest.fn(() => ({ name: 'auth' })),
  getReactNativePersistence: jest.fn(() => 'persistence'),
}))

/**
 * A fresh copy of the module (it keeps one Auth instance) with these variables set, and the
 * `initializeAuth` mock it uses (isolated modules get their own mocks).
 */
function loadWith(variables: Partial<typeof VARIABLES>) {
  for (const name of Object.keys(VARIABLES)) {
    delete process.env[name]
  }
  Object.assign(process.env, variables)
  let loaded:
    | { firebase: typeof import('../firebase'); initializeAuth: jest.Mock }
    | undefined
  jest.isolateModules(() => {
    loaded = {
      firebase: jest.requireActual<typeof import('../firebase')>('../firebase'),
      initializeAuth: jest.requireMock('firebase/auth').initializeAuth,
    }
  })
  if (!loaded) {
    throw new Error('module not loaded')
  }
  return loaded
}

describe('firebase', () => {
  const saved = { ...process.env }
  afterEach(() => {
    process.env = { ...saved }
  })

  it('reads the config from the EXPO_PUBLIC_FIREBASE_* variables', () => {
    expect(loadWith(VARIABLES).firebase.readFirebaseConfig()).toEqual({
      apiKey: 'key',
      authDomain: 'favs.firebaseapp.com',
      projectId: 'favs',
      appId: '1:123:android:abc',
    })
  })

  it('has no config, and no Auth, when a variable is missing', () => {
    const { EXPO_PUBLIC_FIREBASE_APP_ID: _, ...partial } = VARIABLES
    const { firebase } = loadWith(partial)

    expect(firebase.readFirebaseConfig()).toBeNull()
    expect(firebase.getFirebaseAuth()).toBeNull()
  })

  it('creates Auth once, with its session persisted in AsyncStorage', () => {
    const { firebase, initializeAuth } = loadWith(VARIABLES)

    const auth = firebase.getFirebaseAuth()

    expect(firebase.getFirebaseAuth()).toBe(auth)
    expect(initializeAuth).toHaveBeenCalledTimes(1)
    expect(initializeAuth).toHaveBeenCalledWith(
      { name: 'app' },
      { persistence: 'persistence' }
    )
  })
})
