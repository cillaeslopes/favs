import type enAbout from './locales/en/about.json'
import type enAccount from './locales/en/account.json'
import type enAddLink from './locales/en/add-link.json'
import type enBackup from './locales/en/backup.json'
import type enAllLinks from './locales/en/all-links.json'
import type enCollections from './locales/en/collections.json'
import type enTags from './locales/en/tags.json'
import type enCommon from './locales/en/common.json'
import type enHome from './locales/en/home.json'
import type enLibrary from './locales/en/library.json'

// Types translation keys from the English resources (the source of truth): `t('home:…')` with an
// unknown key is a type error. Plural suffixes (_zero, _one, _many, _other) are handled by i18next.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common'
    resources: {
      common: typeof enCommon
      home: typeof enHome
      addLink: typeof enAddLink
      allLinks: typeof enAllLinks
      collections: typeof enCollections
      tags: typeof enTags
      about: typeof enAbout
      backup: typeof enBackup
      account: typeof enAccount
      library: typeof enLibrary
    }
  }
}
