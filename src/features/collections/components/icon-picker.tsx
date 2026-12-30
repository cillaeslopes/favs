import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, View } from 'react-native'

import { Icon, SearchField, Text } from '@/components/ui'
import { colors, radius, spacing } from '@/theme'

import { useIconLabel } from '../hooks/use-icon-label'
import {
  COLLECTION_ICON_CHOICES,
  MAIN_COLLECTION_ICONS,
  type CollectionIconName,
} from '../icons'
import { searchIcons } from '../services/icon-search'
import { CollectionGlyph } from './collection-icon'
import { IconPickerSheet } from './icon-picker-sheet'

/** Icons in the row while searching: the best matches (the rest are in the sheet). */
const ROW_MATCHES = 6
const OPTION_MAX_SIZE = 48
const GLYPH_SIZE = 24

export type IconPickerProps = {
  value: CollectionIconName
  onChange: (icon: CollectionIconName) => void
}

/**
 * Choosing a collection's icon: a search field, then a single row of icons and a "+" that opens
 * all the icon choices (`COLLECTION_ICON_CHOICES`) in a sheet. The row shows the main icons (plus the chosen one, if it's another), or
 * the best matches while searching.
 */
export function IconPicker({ value, onChange }: IconPickerProps) {
  const { t } = useTranslation('collections')
  const { labelOf, searchTermsOf } = useIconLabel()
  const [query, setQuery] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const searching = query.trim() !== ''

  const main: readonly CollectionIconName[] = MAIN_COLLECTION_ICONS
  const row =
    searching ?
      searchIcons(query, COLLECTION_ICON_CHOICES, searchTermsOf).slice(
        0,
        ROW_MATCHES
      )
    : main.includes(value) ? main
    : [value, ...main]

  return (
    <View style={styles.picker}>
      <SearchField
        placeholder={t('iconPicker.search')}
        value={query}
        onChangeText={setQuery}
        onClear={() => setQuery('')}
        clearLabel={t('iconPicker.clearSearch')}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />

      <View style={styles.row} accessibilityRole="radiogroup">
        {row.map(icon => {
          const checked = icon === value
          return (
            <Pressable
              key={icon}
              onPress={() => onChange(icon)}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              accessibilityLabel={labelOf(icon)}
              style={[styles.option, checked && styles.checked]}
            >
              <CollectionGlyph
                icon={icon}
                size={GLYPH_SIZE}
                color={checked ? 'primary' : 'textSecondary'}
              />
            </Pressable>
          )
        })}
        {searching && row.length === 0 ?
          <Text variant="meta" color="textSecondary" style={styles.noMatches}>
            {t('iconPicker.noMatches')}
          </Text>
        : null}
        <Pressable
          onPress={() => setSheetOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('iconPicker.more')}
          style={({ pressed }) => [
            styles.option,
            styles.more,
            pressed && styles.morePressed,
          ]}
        >
          <Icon name="add" color="onPrimary" />
        </Pressable>
      </View>

      {sheetOpen ?
        <IconPickerSheet
          visible
          initialQuery={query}
          selected={value}
          onClose={() => setSheetOpen(false)}
          onChoose={onChange}
        />
      : null}
    </View>
  )
}

const styles = StyleSheet.create({
  picker: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  option: {
    // Share the row: up to seven options fit on a phone in a single line.
    flex: 1,
    maxWidth: OPTION_MAX_SIZE,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  checked: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  more: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  morePressed: {
    backgroundColor: colors.primaryPressed,
  },
  noMatches: {
    flex: 1,
  },
})
