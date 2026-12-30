import type { Persistence, ReactNativeAsyncStorage } from 'firebase/auth'

// At runtime Metro resolves `firebase/auth` to its React Native build (the `react-native` export
// condition), which has `getReactNativePersistence`. TypeScript picks the web typings instead,
// because `@firebase/auth` lists its `types` condition first, so this declares the RN-only export.
// Not a tsconfig `paths` entry: Expo applies those to Metro and Jest too, which would then load
// the .d.ts file as code.
declare module 'firebase/auth' {
  export function getReactNativePersistence(
    storage: ReactNativeAsyncStorage
  ): Persistence
}
