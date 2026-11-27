import { useFonts } from 'expo-font';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { loadLanguagePreference, syncWithDeviceLanguage } from '@/i18n';
import { fontAssets, navigationTheme } from '@/theme';

// Keep the splash screen visible until fonts and the language preference are ready.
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
  const { t } = useTranslation();
  const ready = (fontsLoaded || !!fontError) && languageReady;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style="dark" />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="add-link" options={{ title: t('screens.addLink') }} />
        <Stack.Screen name="all-links" options={{ title: t('screens.allLinks') }} />
      </Stack>
    </ThemeProvider>
  );
}
