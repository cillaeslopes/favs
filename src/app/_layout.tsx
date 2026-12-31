import { useFonts } from 'expo-font'
import { Stack, ThemeProvider } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AppState, StyleSheet } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'

import { useUpdatePrompt } from '@/features/about'
import { AuthProvider } from '@/features/auth'
import { LibraryGate } from '@/features/library'
import { loadLanguagePreference, syncWithDeviceLanguage } from '@/i18n'
import { fontAssets, navigationTheme } from '@/theme'

// Keep the splash screen visible until the fonts and the language preference are ready.
SplashScreen.preventAutoHideAsync()

// A shared link opens the app right on it: going back leads to the tabs, not out of the app.
export const unstable_settings = { anchor: '(tabs)' }

function useLanguageReady() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        await loadLanguagePreference()
      } catch {
        // Start in the current language rather than stay on the splash screen.
      }
      setReady(true)
    }
    load()

    // Android doesn't restart the app when the device language changes: re-check on foreground.
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        syncWithDeviceLanguage()
      }
    })
    return () => subscription.remove()
  }, [])

  return ready
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets)
  const languageReady = useLanguageReady()
  const ready = (fontsLoaded || !!fontError) && languageReady

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync()
    }
  }, [ready])
  useUpdatePrompt(ready)

  if (!ready) {
    return null
  }

  return (
    // Swipe gestures (e.g. on link cards) only work inside this root view.
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider value={navigationTheme}>
        <AuthProvider>
          <StatusBar style="dark" />
          <LibraryGate>
            <AppNavigator />
          </LibraryGate>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  )
}

/** The app's screens, once there's an account and its data. */
function AppNavigator() {
  const { t } = useTranslation()

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="add-link" options={{ title: t('screens.addLink') }} />
      <Stack.Screen
        name="edit-link/[id]"
        options={{ title: t('screens.editLink') }}
      />
      <Stack.Screen
        name="all-links"
        options={{ title: t('screens.allLinks') }}
      />
      <Stack.Screen
        name="new-collection"
        options={{ title: t('screens.newCollection') }}
      />
      <Stack.Screen
        name="edit-collection/[id]"
        options={{ title: t('screens.editCollection') }}
      />
      <Stack.Screen name="collection/[id]" options={{ title: '' }} />
      <Stack.Screen name="group/[id]" options={{ title: '' }} />
      <Stack.Screen name="s/[token]" options={{ title: t('screens.shared') }} />
      <Stack.Screen name="tag/[tag]" options={{ title: '' }} />
      <Stack.Screen name="about" options={{ title: t('screens.about') }} />
    </Stack>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
})
