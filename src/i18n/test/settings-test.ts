import {
  FALLBACK_LANGUAGE,
  isSupportedLanguage,
  resolveDeviceLanguage,
} from '../settings'

const locale = (languageTag: string) => ({
  languageTag,
  languageCode: languageTag.split('-')[0],
})

describe('resolveDeviceLanguage', () => {
  it.each(['pt', 'pt-BR', 'pt-PT', 'pt-AO'])('maps %s to pt-BR', tag => {
    expect(resolveDeviceLanguage([locale(tag)])).toBe('pt-BR')
  })

  it.each(['en', 'en-US', 'en-GB'])('maps %s to en', tag => {
    expect(resolveDeviceLanguage([locale(tag)])).toBe('en')
  })

  it('falls back to English for unsupported locales', () => {
    expect(resolveDeviceLanguage([locale('fr-FR'), locale('ja-JP')])).toBe(
      FALLBACK_LANGUAGE
    )
    expect(FALLBACK_LANGUAGE).toBe('en')
  })

  it('falls back to English when there are no locales', () => {
    expect(resolveDeviceLanguage([])).toBe('en')
  })

  it("follows the user's order of preference, skipping unsupported locales", () => {
    expect(
      resolveDeviceLanguage([locale('fr-FR'), locale('pt-BR'), locale('en-US')])
    ).toBe('pt-BR')
  })

  it('uses the language tag when the language code is missing', () => {
    expect(
      resolveDeviceLanguage([{ languageTag: 'pt-PT', languageCode: null }])
    ).toBe('pt-BR')
  })
})

describe('isSupportedLanguage', () => {
  it('accepts only supported languages', () => {
    expect(isSupportedLanguage('en')).toBe(true)
    expect(isSupportedLanguage('pt-BR')).toBe(true)
    expect(isSupportedLanguage('pt')).toBe(false)
    expect(isSupportedLanguage(null)).toBe(false)
  })
})
