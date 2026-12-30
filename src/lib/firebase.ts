import AsyncStorage from '@react-native-async-storage/async-storage'
import { initializeApp, type FirebaseOptions } from 'firebase/app'
import {
  getReactNativePersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth'

/**
 * The Firebase web app config, from `EXPO_PUBLIC_FIREBASE_*` variables (`.env` locally, EAS
 * environment variables in builds). Expo inlines them at build time, so each one must be read as
 * a literal `process.env.EXPO_PUBLIC_…` expression. Returns null when any of them is missing.
 */
export function readFirebaseConfig(): FirebaseOptions | null {
  const config = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  }
  const complete = Object.values(config).every(
    value => typeof value === 'string' && value
  )
  return complete ? config : null
}

let auth: Auth | null | undefined

/**
 * The app's Firebase Auth instance, created on first use with its session persisted in
 * AsyncStorage (it survives restarts). Null when Firebase isn't configured.
 */
export function getFirebaseAuth(): Auth | null {
  if (auth !== undefined) {
    return auth
  }
  const config = readFirebaseConfig()
  auth =
    config ?
      initializeAuth(initializeApp(config), {
        persistence: getReactNativePersistence(AsyncStorage),
      })
    : null
  return auth
}
