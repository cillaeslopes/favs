import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { Button, Icon, Sheet, Text } from '@/components/ui'
import { CollectionIcon, useCollections } from '@/features/collections'
import { colors, radius, spacing } from '@/theme'

import { useLinks } from '../hooks/use-links'
import { getDomain } from '../services/get-domain'
import { getRecentLinks } from '../services/get-recent-links'

const LIST_MAX_HEIGHT = 420

export type ExportSheetProps = {
  visible: boolean
  onClose: () => void
  /** "Export": the selected link ids. The sheet closes itself first. */
  onExport: (linkIds: ReadonlySet<string>) => void
}

/**
 * Sheet to choose what to export: "Select all", then the collections (checking one selects all
 * its links), then every link. A collection shows as checked when all its links are selected.
 * Mount it when it opens so it starts with nothing selected.
 */
export function ExportSheet({ visible, onClose, onExport }: ExportSheetProps) {
  const { t } = useTranslation('home')
  const { links } = useLinks()
  const { collections } = useCollections()
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const sorted = getRecentLinks(links)

  const linksIn = (collectionId: string) =>
    links
      .filter(link => link.collectionIds?.includes(collectionId))
      .map(({ id }) => id)
  const allSelected =
    links.length > 0 && links.every(link => selected.has(link.id))
  const withLinks = collections.filter(
    collection => linksIn(collection.id).length > 0
  )

  function setMany(ids: readonly string[], on: boolean) {
    setSelected(current => {
      const next = new Set(current)
      for (const id of ids) {
        if (on) {
          next.add(id)
        } else {
          next.delete(id)
        }
      }
      return next
    })
  }

  function exportSelection() {
    onClose()
    onExport(selected)
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('transfer.export.title')}
      closeLabel={t('transfer.export.close')}
    >
      <ScrollView style={styles.list}>
        <CheckRow
          label={t('transfer.export.selectAll')}
          checked={allSelected}
          onPress={() =>
            setMany(
              links.map(({ id }) => id),
              !allSelected
            )
          }
        />

        {withLinks.length > 0 ?
          <>
            <Text
              variant="meta"
              color="textSecondary"
              accessibilityRole="header"
              style={styles.heading}
            >
              {t('transfer.export.collections')}
            </Text>
            {withLinks.map(collection => {
              const ids = linksIn(collection.id)
              const checked = ids.every(id => selected.has(id))
              const count = t('transfer.export.collectionCount', {
                count: ids.length,
              })
              return (
                <CheckRow
                  key={collection.id}
                  label={collection.name}
                  detail={count}
                  accessibilityLabel={`${collection.name}, ${count}`}
                  checked={checked}
                  onPress={() => setMany(ids, !checked)}
                  leading={
                    <CollectionIcon
                      icon={collection.icon}
                      color={collection.color}
                      size={36}
                    />
                  }
                />
              )
            })}
          </>
        : null}

        <Text
          variant="meta"
          color="textSecondary"
          accessibilityRole="header"
          style={styles.heading}
        >
          {t('transfer.export.links')}
        </Text>
        {sorted.map(link => {
          const domain = getDomain(link.url)
          return (
            <CheckRow
              key={link.id}
              label={link.title}
              detail={domain}
              accessibilityLabel={`${link.title}, ${domain}`}
              checked={selected.has(link.id)}
              onPress={() => setMany([link.id], !selected.has(link.id))}
            />
          )
        })}
      </ScrollView>

      <View style={styles.footer}>
        <Text
          variant="meta"
          color="textSecondary"
          accessibilityLiveRegion="polite"
        >
          {t('transfer.export.selectedCount', { count: selected.size })}
        </Text>
        <Button
          icon="ios_share"
          label={t('transfer.export.confirm')}
          disabled={selected.size === 0}
          onPress={exportSelection}
        />
      </View>
    </Sheet>
  )
}

type CheckRowProps = {
  label: string
  detail?: string
  accessibilityLabel?: string
  checked: boolean
  onPress: () => void
  leading?: ReactNode
}

/** A checklist row: optional leading visual, label (user content as-is), detail and a checkbox. */
function CheckRow({
  label,
  detail,
  accessibilityLabel,
  checked,
  onPress,
  leading,
}: CheckRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {leading}
      <View style={styles.text}>
        <Text numberOfLines={1}>{label}</Text>
        {detail ?
          <Text variant="meta" color="textSecondary" numberOfLines={1}>
            {detail}
          </Text>
        : null}
      </View>
      <Icon
        name={checked ? 'check_box' : 'check_box_outline_blank'}
        color={checked ? 'primary' : 'textSecondary'}
      />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  list: {
    maxHeight: LIST_MAX_HEIGHT,
  },
  heading: {
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    minHeight: 48,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  pressed: {
    backgroundColor: colors.background,
  },
  text: {
    flex: 1,
    gap: spacing.xs / 2,
  },
  footer: {
    gap: spacing.md,
  },
})
