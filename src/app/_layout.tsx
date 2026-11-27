import { useFonts } from 'expo-font';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { LinksProvider, useStoredLinks } from '@/features/links';
import { loadLanguagePreference, syncWithDeviceLanguage } from '@/i18n';
import { fontAssets, navigationTheme } from '@/theme';

// Keep the splash screen visible until fonts, the language preference and saved links are ready.
SplashScreen.preventAutoHideAsync();

function useLanguageReady() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadLanguagePreference().finally(() => setReady(true));

    // Android doesn't restart the app when the device language changes: re-check on foreground.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncWithDeviceLanguage();
    });
    return () => subscription.remove();
  }, []);

  return ready;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const languageReady = useLanguageReady();
  const storedLinks = useStoredLinks();
  const { t } = useTranslation();
  const ready = (fontsLoaded || !!fontError) && languageReady && storedLinks !== null;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready || storedLinks === null) {
    return null;
  }

  return (
    <ThemeProvider value={navigationTheme}>
      <LinksProvider initialLinks={storedLinks}>
        <StatusBar style="dark" />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="add-link" options={{ title: t('screens.addLink') }} />
          <Stack.Screen name="edit-link/[id]" options={{ title: t('screens.editLink') }} />
          <Stack.Screen name="all-links" options={{ title: t('screens.allLinks') }} />
        </Stack>
      </LinksProvider>
    </ThemeProvider>
  );
}
