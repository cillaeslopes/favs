import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';

import {
  clearLanguagePreference,
  getLanguage,
  i18n,
  loadLanguagePreference,
  setLanguage,
  syncWithDeviceLanguage,
} from '..';
import { LANGUAGE_STORAGE_KEY } from '../settings';

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageTag: 'en-US', languageCode: 'en' }]),
}));

function setDeviceLocale(languageTag: string) {
  jest
    .mocked(getLocales)
    .mockReturnValue([
      { languageTag, languageCode: languageTag.split('-')[0] } as ReturnType<typeof getLocales>[0],
    ]);
}

beforeEach(async () => {
  await AsyncStorage.clear();
  setDeviceLocale('en-US');
  await clearLanguagePreference();
});

describe('language detection', () => {
  it('uses the device language when there is no saved preference', async () => {
    setDeviceLocale('pt-PT');
    await loadLanguagePreference();
    expect(getLanguage()).toBe('pt-BR');
  });

  it('falls back to English for unsupported device locales', async () => {
    setDeviceLocale('de-DE');
    await loadLanguagePreference();
    expect(getLanguage()).toBe('en');
  });
});

describe('manual preference', () => {
  it('takes priority over the device language', async () => {
    setDeviceLocale('pt-BR');
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    await loadLanguagePreference();
    expect(getLanguage()).toBe('en');
  });

  it('is persisted and restored on the next launch', async () => {
    await setLanguage('pt-BR');
    expect(getLanguage()).toBe('pt-BR');
    expect(await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('pt-BR');

    // Next launch: i18n starts from the device language, then loads the saved choice.
    await i18n.changeLanguage('en');
    await loadLanguagePreference();
    expect(getLanguage()).toBe('pt-BR');
  });

  it('ignores an unknown saved value', async () => {
    setDeviceLocale('pt-BR');
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, 'klingon');
    await loadLanguagePreference();
    expect(getLanguage()).toBe('pt-BR');
  });

  it('can be cleared to follow the device again', async () => {
    setDeviceLocale('pt-BR');
    await setLanguage('en');
    await clearLanguagePreference();
    expect(getLanguage()).toBe('pt-BR');
    expect(await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull();
  });
});

describe('syncWithDeviceLanguage', () => {
  it('follows a device language change when there is no manual choice', async () => {
    setDeviceLocale('pt-BR');
    await syncWithDeviceLanguage();
    expect(getLanguage()).toBe('pt-BR');
  });

  it('keeps the manual choice when the device language changes', async () => {
    await setLanguage('en');
    setDeviceLocale('pt-BR');
    await syncWithDeviceLanguage();
    expect(getLanguage()).toBe('en');
  });
});

describe('translations', () => {
  it('falls back to English when a key is missing in pt-BR', async () => {
    i18n.addResource('en', 'common', 'test.onlyInEnglish', 'Only in English');
    await setLanguage('pt-BR');
    expect(i18n.t('common:test.onlyInEnglish' as never)).toBe('Only in English');
  });

  it.each([
    ['en', 0, 'No links'],
    ['en', 1, '1 link'],
    ['en', 1234, '1,234 links'],
    ['pt-BR', 0, 'Nenhum link'],
    ['pt-BR', 1, '1 link'],
    ['pt-BR', 2, '2 links'],
    ['pt-BR', 1234, '1.234 links'],
    ['pt-BR', 1000000, '1.000.000 links'],
  ] as const)('pluralizes and formats counts (%s, %d)', async (language, count, expected) => {
    await setLanguage(language);
    expect(i18n.t('home:collections.linkCount', { count })).toBe(expected);
  });

  it('formats dates for the current language', async () => {
    const date = new Date(Date.UTC(2026, 10, 27, 12));
    const format = (lng: string) =>
      i18n.services.formatter?.format(date, 'datetime', lng, {
        dateStyle: 'long',
        timeZone: 'UTC',
      });
    expect(format('en')).toBe('November 27, 2026');
    expect(format('pt-BR')).toBe('27 de novembro de 2026');
  });
});
