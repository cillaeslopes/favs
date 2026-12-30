import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  FlatList,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native'

import { SearchField, Sheet, Text } from '@/components/ui'
import { colors, radius, spacing } from '@/theme'

import { useIconLabel } from '../hooks/use-icon-label'
import {
  COLLECTION_ICON_CHOICES,
  COLLECTION_ICON_GROUPS,
  type CollectionIconGroupId,
  type CollectionIconName,
} from '../icons'
import {
  groupedIconRows,
  iconGridLayout,
  plainIconRows,
  type IconGridRow,
} from '../services/icon-grid'
import { normalizeSearchText, searchIcons } from '../services/icon-search'
import { CollectionGlyph } from './collection-icon'

const COLUMNS = 6
const CELL_GAP = spacing.sm
const GLYPH_SIZE = 24
/** A group's title row, spacing above it included. Fixed, so rows can be placed without measuring. */
const HEADING_HEIGHT = 40
/** Share of the screen height the grid takes: a large, scrollable panel. */
const LIST_HEIGHT_RATIO = 0.6

type Row = IconGridRow<CollectionIconName, CollectionIconGroupId>

export type IconPickerSheetProps = {
  visible: boolean
  /** Search text to start with (what was typed in the form). */
  initialQuery: string
  selected: CollectionIconName
  onClose: () => void
  /** The chosen icon. The sheet closes itself first. */
  onChoose: (icon: CollectionIconName) => void
}

/**
 * Sheet with all the icon choices (`COLLECTION_ICON_GROUPS`) in a scrollable grid under each
 * group's title, and a search field on top. While searching, it shows the matches by relevance,
 * without titles. Mount it when it opens (`{open && <IconPickerSheet visible … />}`) so it starts
 * from `initialQuery` each time.
 */
export function IconPickerSheet({
  visible,
  initialQuery,
  selected,
  onClose,
  onChoose,
}: IconPickerSheetProps) {
  const { t } = useTranslation('collections')
  const { labelOf, searchTermsOf } = useIconLabel()
  const { height, width } = useWindowDimensions()
  const [query, setQuery] = useState(initialQuery)

  const rows: Row[] =
    normalizeSearchText(query) === '' ?
      groupedIconRows(COLLECTION_ICON_GROUPS, COLUMNS)
    : plainIconRows(
        searchIcons(query, COLLECTION_ICON_CHOICES, searchTermsOf),
        COLUMNS
      )

  // The panel has `spacing.xl` padding on each side; cells share the rest.
  const cellSize = (width - spacing.xl * 2 - CELL_GAP * (COLUMNS - 1)) / COLUMNS
  const layout = iconGridLayout(rows, {
    heading: HEADING_HEIGHT,
    icons: cellSize + CELL_GAP,
  })

  function choose(icon: CollectionIconName) {
    onClose()
    onChoose(icon)
  }

  function renderRow({ item: row }: { item: Row }) {
    if (row.kind === 'heading') {
      return (
        <View style={styles.heading}>
          <Text
            variant="eyebrow"
            color="textSecondary"
            accessibilityRole="header"
          >
            {t(`iconGroups.${row.groupId}`)}
          </Text>
        </View>
      )
    }
    return (
      <View style={styles.row}>
        {row.icons.map(icon => {
          const checked = icon === selected
          return (
            <Pressable
              key={icon}
              onPress={() => choose(icon)}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              accessibilityLabel={labelOf(icon)}
              style={({ pressed }) => [
                styles.cell,
                { width: cellSize, height: cellSize },
                checked && styles.checked,
                pressed && styles.pressed,
              ]}
            >
              <CollectionGlyph
                icon={icon}
                size={GLYPH_SIZE}
                color={checked ? 'primary' : 'text'}
              />
            </Pressable>
          )
        })}
      </View>
    )
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('iconPicker.title')}
      closeLabel={t('iconPicker.close')}
    >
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
      <FlatList
        data={rows}
        keyExtractor={row => row.key}
        renderItem={renderRow}
        style={{ height: height * LIST_HEIGHT_RATIO }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        // Draw only around what's on screen, however long the list grows.
        initialNumToRender={12}
        maxToRenderPerBatch={10}
        windowSize={11}
        getItemLayout={(_data, index) => layout(index)}
        ListEmptyComponent={
          <Text color="textSecondary">{t('iconPicker.noMatches')}</Text>
        }
      />
    </Sheet>
  )
}

const styles = StyleSheet.create({
  heading: {
    height: HEADING_HEIGHT,
    justifyContent: 'flex-end',
    paddingBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: CELL_GAP,
    // Spacing between rows lives in each row, so every row is exactly as tall as `layout` says.
    // A `gap` on the list would also space the placeholders for rows not drawn yet.
    marginBottom: CELL_GAP,
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  checked: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primarySubtle,
  },
  pressed: {
    backgroundColor: colors.background,
  },
})
