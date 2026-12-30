import { useTranslation } from 'react-i18next'

import { getIconTags, type CollectionIconName } from '../icons'
import { humanizeIconName, type IconSearchTerms } from '../services/icon-search'

/**
 * Names for collection icons: translated (`collections:icons.<name>`, which every icon choice has),
 * or, for icons outside the choices (saved before the list changed), their English Lucide name
 * (`Paw print`).
 */
export function useIconLabel() {
  const { i18n } = useTranslation('collections')

  function translated(icon: CollectionIconName): string | undefined {
    const value: unknown = i18n.getResource(
      i18n.language,
      'collections',
      `icons.${icon}`
    )
    return typeof value === 'string' ? value : undefined
  }

  return {
    /** What screen readers say for the icon. */
    labelOf: (icon: CollectionIconName) =>
      translated(icon) ?? humanizeIconName(icon),
    /** What a search matches: the translated and English names, then Lucide's (English) tags. */
    searchTermsOf: (icon: CollectionIconName): IconSearchTerms => {
      const english = humanizeIconName(icon)
      const label = translated(icon)
      return {
        names: label ? [label, english] : [english],
        tags: getIconTags(icon),
      }
    },
  }
}
