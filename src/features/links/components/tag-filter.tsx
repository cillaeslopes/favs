import { useTranslation } from 'react-i18next'
import { Pressable, ScrollView, StyleSheet } from 'react-native'

import { Icon, Text } from '@/components/ui'
import { colors, radius, spacing } from '@/theme'

import type { TagFilterOption } from '../services/tags'

export type TagFilterProps = {
  options: readonly TagFilterOption[]
  onToggle: (tag: string) => void
  /** Shows the filter without letting it change (e.g. while selecting links). */
  disabled?: boolean
}

/** A row of tags (user content, as-is) that scrolls sideways; each one switches on and off. */
export function TagFilter({ options, onToggle, disabled }: TagFilterProps) {
  const { t } = useTranslation('allLinks')

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.row, disabled && styles.disabled]}
      contentContainerStyle={styles.content}
    >
      {options.map(({ tag, selected }) => (
        <Pressable
          key={tag}
          onPress={() => onToggle(tag)}
          disabled={disabled}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: selected, disabled }}
          accessibilityLabel={t('filter.byTag', { tag })}
          hitSlop={{ top: spacing.xs, bottom: spacing.xs }}
          style={({ pressed }) => [
            styles.chip,
            selected && styles.selected,
            pressed && styles.pressed,
          ]}
        >
          {selected ?
            <Icon name="check" color="onAccent" size={16} />
          : null}
          <Text variant="label" color="onAccent">
            {tag}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  // Without this the row would share the screen's height with the list.
  row: {
    flexGrow: 0,
    flexShrink: 0,
  },
  content: {
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.accentSubtle,
    backgroundColor: colors.accentSubtle,
  },
  selected: {
    borderColor: colors.onAccent,
    backgroundColor: colors.accent,
  },
  pressed: {
    opacity: 0.6,
  },
  disabled: {
    opacity: 0.5,
  },
})
