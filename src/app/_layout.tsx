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
import { useBackupReminderResponse } from '@/features/backup'
import {
  CollectionsProvider,
  useStoredCollections,
} from '@/features/collections'
import { LinksProvider, useStoredLinks } from '@/features/links'
import { loadLanguagePreference, syncWithDeviceLanguage } from '@/i18n'
import { fontAssets, navigationTheme } from '@/theme'

// Keep the splash screen visible until fonts, the language preference and saved data are ready.
SplashScreen.preventAutoHideAsync()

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
  const storedLinks = useStoredLinks()
  const storedCollections = useStoredCollections()
  const { t } = useTranslation()
  const ready =
    (fontsLoaded || !!fontError) &&
    languageReady &&
    storedLinks !== null &&
    storedCollections !== null

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync()
    }
  }, [ready])
  useBackupReminderResponse(ready)
  useUpdatePrompt(ready)

  if (!ready || storedLinks === null || storedCollections === null) {
    return null
  }

  return (
    // Swipe gestures (e.g. on link cards) only work inside this root view.
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider value={navigationTheme}>
        <AuthProvider>
          <CollectionsProvider initialData={storedCollections}>
            <LinksProvider initialLinks={storedLinks}>
              <StatusBar style="dark" />
              <Stack>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen
                  name="add-link"
                  options={{ title: t('screens.addLink') }}
                />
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
                <Stack.Screen name="tag/[tag]" options={{ title: '' }} />
                <Stack.Screen
                  name="about"
                  options={{ title: t('screens.about') }}
                />
                <Stack.Screen
                  name="backup"
                  options={{ title: t('screens.backup') }}
                />
              </Stack>
            </LinksProvider>
          </CollectionsProvider>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
})
