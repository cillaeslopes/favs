import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui'
import { useCollections } from '@/features/collections'
import { spacing } from '@/theme'

import { useLinks } from '../hooks/use-links'
import { searchLinks } from '../services/search-links'
import type { SavedLink } from '../types'
import { LinkCard } from './link-card'

export type LinkSearchResultsProps = {
  /** What the user typed. */
  query: string
  /** "Edit" in a card's actions menu. Navigation is up to the screen. */
  onEdit: (link: SavedLink) => void
}

/**
 * The links matching a search (title, domain, tags and collection names; see `searchLinks`),
 * newest first, as the same cards as Home, under a "Results" header with the count.
 */
export function LinkSearchResults({ query, onEdit }: LinkSearchResultsProps) {
  const { t } = useTranslation('home')
  const { links } = useLinks()
  const { collections } = useCollections()
  const names = new Map(collections.map(({ id, name }) => [id, name]))
  const results = searchLinks(links, query, names)

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text variant="subtitle" accessibilityRole="header">
          {t('search.resultsTitle')}
        </Text>
        {results.length > 0 ?
          <Text
            variant="meta"
            color="textSecondary"
            accessibilityLiveRegion="polite"
          >
            {t('search.resultCount', { count: results.length })}
          </Text>
        : null}
      </View>
      {results.length > 0 ?
        <View style={styles.cards}>
          {results.map(link => (
            <LinkCard key={link.id} link={link} onEdit={onEdit} />
          ))}
        </View>
      : <Text color="textSecondary" accessibilityLiveRegion="polite">
          {t('search.noMatches', { query: query.trim().replace(/\s+/g, ' ') })}
        </Text>
      }
    </View>
  )
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  cards: {
    gap: spacing.md,
  },
})
