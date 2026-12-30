import { resources } from '..'
import { SUPPORTED_LANGUAGES } from '../settings'

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/

type Tree = { [key: string]: string | Tree }

function flatten(tree: Tree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ?
      [`${prefix}${key}`]
    : flatten(value, `${prefix}${key}.`)
  )
}

function keysOf(language: (typeof SUPPORTED_LANGUAGES)[number]) {
  return Object.entries(resources[language]).flatMap(([ns, tree]) =>
    flatten(tree as Tree).map(key => `${ns}:${key}`)
  )
}

describe('translation resources', () => {
  const english = keysOf('en')
  const baseKeys = (keys: string[]) => [
    ...new Set(keys.map(k => k.replace(PLURAL_SUFFIX, ''))),
  ]

  it.each(SUPPORTED_LANGUAGES)('%s has the same keys as English', language => {
    expect(baseKeys(keysOf(language)).sort()).toEqual(baseKeys(english).sort())
  })

  it.each(SUPPORTED_LANGUAGES)(
    '%s has every plural form its language needs',
    language => {
      const keys = keysOf(language)
      const categories = new Intl.PluralRules(language).resolvedOptions()
        .pluralCategories
      const pluralBases = baseKeys(keys.filter(key => PLURAL_SUFFIX.test(key)))

      for (const base of pluralBases) {
        for (const category of categories) {
          expect(keys).toContain(`${base}_${category}`)
        }
      }
    }
  )
})
