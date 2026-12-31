import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ActivityIndicator,
  Alert,
  SectionList,
  StyleSheet,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { ActionBar, actionBarButtonStyle, Button, Text } from '@/components/ui'
import { CollectionIcon } from '@/features/collections'
import { LinkCard } from '@/features/links'
import { colors, spacing } from '@/theme'

import { useShares } from '../hooks/use-shares'
import type { SharedContentState } from '../hooks/use-shared-content'
import type { SharedContent, ShareTarget } from '../types'

export type SharedViewProps = {
  token: string
  state: SharedContentState
  onRetry: () => void
  /** After a copy: opens the new collection or group. Navigation is up to the screen. */
  onCopied: (target: ShareTarget) => void
  /** After taking off the list one that's gone: nothing is left to see here. */
  onRemoved: () => void
}

/**
 * What someone else shared, to view only: its links, and buttons to keep it in the app (always
 * showing the original) or to copy it into the account.
 */
export function SharedView({
  token,
  state,
  onRetry,
  onCopied,
  onRemoved,
}: SharedViewProps) {
  const { t } = useTranslation('shares')
  const insets = useSafeAreaInsets()
  const { saved, save, unsave, copy } = useShares()
  const [busy, setBusy] = useState(false)
  const isSaved = saved.some(item => item.token === token)

  /** Runs one action at a time, and tells the user if it fails. */
  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true)
    try {
      await action()
    } catch {
      Alert.alert(failure)
    }
    setBusy(false)
  }

  if (state.status === 'loading') {
    return (
      <View style={styles.message}>
        <ActivityIndicator
          color={colors.primary}
          size="large"
          accessibilityLabel={t('view.loading')}
        />
      </View>
    )
  }

  if (state.status === 'failed') {
    return (
      <View style={styles.message}>
        <Text
          variant="subtitle"
          accessibilityRole="header"
          style={styles.center}
        >
          {t(state.gone ? 'gone.title' : 'failed.title')}
        </Text>
        <Text color="textSecondary" style={styles.center}>
          {t(state.gone ? 'gone.message' : 'failed.message')}
        </Text>
        {!state.gone ?
          <Button icon="refresh" label={t('failed.retry')} onPress={onRetry} />
        : isSaved ?
          <Button
            variant="secondary"
            icon="bookmark_remove"
            label={t('actions.unsave')}
            disabled={busy}
            onPress={() =>
              void run(async () => {
                await unsave(token)
                onRemoved()
              }, t('actions.unsaveFailed'))
            }
          />
        : null}
      </View>
    )
  }

  const { content } = state

  return (
    <View style={styles.screen}>
      <SectionList
        sections={sectionsOf(content)}
        // The same link may be in several collections of a group.
        keyExtractor={link => link.id}
        renderItem={({ item }) => <LinkCard link={item} />}
        renderSectionHeader={({ section: { collection } }) =>
          content.type === 'group' ?
            <View style={styles.section}>
              <CollectionIcon
                icon={collection.icon}
                color={collection.color}
                size={24}
              />
              <Text accessibilityRole="header" style={styles.sectionName}>
                {collection.name}
              </Text>
            </View>
          : null
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="title" accessibilityRole="header">
              {content.name}
            </Text>
            <Text variant="meta" color="textSecondary">
              {t('view.summary', { count: content.links.length })}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <Text color="textSecondary">{t('view.empty')}</Text>
        }
        ItemSeparatorComponent={Separator}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
      />
      <ActionBar style={{ paddingBottom: insets.bottom + spacing.lg }}>
        {isSaved ?
          <Button
            variant="secondary"
            icon="bookmark_remove"
            label={t('actions.unsave')}
            disabled={busy}
            onPress={() =>
              void run(() => unsave(token), t('actions.unsaveFailed'))
            }
            style={actionBarButtonStyle}
          />
        : <Button
            variant="secondary"
            icon="bookmark_add"
            label={t('actions.save')}
            accessibilityHint={t('actions.saveHint')}
            disabled={busy}
            onPress={() => void run(() => save(token), t('actions.saveFailed'))}
            style={actionBarButtonStyle}
          />
        }
        <Button
          icon="content_copy"
          label={t('actions.copy')}
          accessibilityHint={t('actions.copyHint')}
          disabled={busy}
          onPress={() =>
            void run(
              async () => onCopied(await copy(token)),
              t('actions.copyFailed')
            )
          }
          style={actionBarButtonStyle}
        />
      </ActionBar>
    </View>
  )
}

/** One section per collection that has links. */
function sectionsOf({ collections, links }: SharedContent) {
  return collections
    .map(collection => ({
      key: collection.id,
      collection,
      data: links.filter(link => link.collectionIds?.includes(collection.id)),
    }))
    .filter(({ data }) => data.length > 0)
}

function Separator() {
  return <View style={styles.separator} />
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  message: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.lg,
    padding: spacing.xl,
  },
  center: {
    textAlign: 'center',
  },
  list: {
    padding: spacing.xl,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  sectionName: {
    flexShrink: 1,
  },
  separator: {
    height: spacing.md,
  },
})
