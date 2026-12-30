import { isRunningInExpoGo } from 'expo'
import * as Application from 'expo-application'
import Constants from 'expo-constants'

import type { AppVersion } from '../types'

/**
 * The installed app's version. In Expo Go the native values are Expo Go's own (e.g. `58.0.5`),
 * so the name comes from app.json and the build is unknown.
 */
export function getInstalledVersion(): AppVersion {
  // Not `Constants.executionEnvironment`: on Android it says `bare` in Expo Go too.
  if (isRunningInExpoGo()) {
    return { name: Constants.expoConfig?.version ?? '', build: null }
  }
  const build = Number.parseInt(Application.nativeBuildVersion ?? '', 10)
  return {
    name:
      Application.nativeApplicationVersion ??
      Constants.expoConfig?.version ??
      '',
    build: Number.isInteger(build) ? build : null,
  }
}
