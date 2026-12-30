import { router } from 'expo-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import {
  Button,
  FAB_SIZE,
  Fab,
  ImageWithFallback,
  SearchField,
  SectionHeader,
  Text,
} from '@/components/ui'
import { VersionFooter } from '@/features/about'
import {
  getRecentLinks,
  LinkCard,
  LinkSearchResults,
  LinkTransferActions,
  useLinks,
} from '@/features/links'
import { colors, radius, spacing } from '@/theme'

const RECENT_LIMIT = 5
const CONTENT_MAX_WIDTH = 640
const LOGO_SIZE = 72

const logo = require('../../../assets/logo.svg')

export default function HomeScreen() {
  const insets = useSafeAreaInsets()
  const { t } = useTranslation(['home', 'common'])
  const { links } = useLinks()
  const recentLinks = getRecentLinks(links, RECENT_LIMIT)
  const [query, setQuery] = useState('')
  const searching = query.trim().length > 0
  const editLink = ({ id }: { id: string }) =>
    router.push({ pathname: '/edit-link/[id]', params: { id } })

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + spacing.xl,
            paddingBottom: FAB_SIZE + spacing.xxxl,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text variant="eyebrow" color="textSecondary">
                {t('header.eyebrow')}
              </Text>
              <Text variant="title" accessibilityRole="header">
                {t('header.title')}
              </Text>
            </View>
            {/* The logo opens the About page (version and updates). */}
            <Pressable
              onPress={() => router.push('/about')}
              accessibilityRole="button"
              accessibilityLabel={t('header.logoLabel')}
              accessibilityHint={t('header.logoHint')}
              style={({ pressed }) => pressed && styles.pressed}
            >
              <ImageWithFallback
                source={logo}
                style={styles.logo}
                contentFit="contain"
              />
            </Pressable>
          </View>

          <SearchField
            placeholder={t('search.placeholder')}
            value={query}
            onChangeText={setQuery}
            onClear={() => setQuery('')}
            clearLabel={t('search.clear')}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <LinkTransferActions />

          {/* While searching, the results take the place of the recent links. */}
          {searching ?
            <LinkSearchResults query={query} onEdit={editLink} />
          : <View style={styles.section}>
              <SectionHeader
                title={t('recent.title')}
                action={
                  recentLinks.length > 0 ?
                    {
                      label: t('common:actions.seeAll'),
                      accessibilityLabel: t('recent.seeAllLabel'),
                      onPress: () => router.push('/all-links'),
                    }
                  : undefined
                }
              />
              {recentLinks.length > 0 ?
                <View style={styles.cards}>
                  {recentLinks.map(link => (
                    <LinkCard key={link.id} link={link} onEdit={editLink} />
                  ))}
                </View>
              : <Text color="textSecondary">{t('recent.empty')}</Text>}
            </View>
          }

          <Button
            variant="secondary"
            icon="cloud_upload"
            label={t('backup.button')}
            accessibilityHint={t('backup.hint')}
            onPress={() => router.push('/backup')}
          />

          <VersionFooter onPress={() => router.push('/about')} />
        </View>
      </ScrollView>

      <Fab
        icon="add_link"
        accessibilityLabel={t('addLink.label')}
        onPress={() => router.push('/add-link')}
        style={[styles.fab, { right: spacing.xl + insets.right }]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
  },
  content: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
    gap: spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end', // the logo's bottom lines up with the title's bottom
    gap: spacing.lg,
  },
  pressed: {
    opacity: 0.7,
  },
  headerText: {
    flex: 1,
    gap: spacing.xs,
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: radius.md,
  },
  section: {
    gap: spacing.lg,
  },
  cards: {
    gap: spacing.md,
  },
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
  },
})
