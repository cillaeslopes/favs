import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, View } from 'react-native'

import { Button, Icon, Sheet, Text, TextField } from '@/components/ui'
import { colors, radius, spacing } from '@/theme'

import { useLinks } from '../hooks/use-links'
import {
  addTag,
  normalizeTag,
  suggestTags,
  TAG_MAX_LENGTH,
  tagKey,
  tagUsage,
} from '../services/tags'
import { TagChip } from './tag-chip'

export type TagsSheetProps = {
  visible: boolean
  /** Tags the link has when the sheet opens. */
  initialTags: readonly string[]
  onClose: () => void
  /** "Done": the chosen tags. The sheet closes itself first. */
  onDone: (tags: string[]) => void
}

/**
 * Sheet to edit a link's tags: the chosen tags (removable), a field with autocomplete from the
 * tags already in use, and Done. Enter, a comma or a suggestion adds a tag. Mount it when it opens
 * so it starts from `initialTags` each time.
 */
export function TagsSheet({
  visible,
  initialTags,
  onClose,
  onDone,
}: TagsSheetProps) {
  const { t } = useTranslation('addLink')
  const { links } = useLinks()
  const known = tagUsage(links)
  const [tags, setTags] = useState<string[]>([...initialTags])
  const [query, setQuery] = useState('')

  const suggestions = suggestTags(query, known, tags)
  const typed = normalizeTag(query)
  // Offer the typed text as a new tag unless it is already a suggestion or chosen.
  const offerNew =
    typed !== null &&
    ![...suggestions, ...tags].some(tag => tagKey(tag) === tagKey(typed))

  function add(input: string) {
    setTags(current => addTag(current, input, known))
    setQuery('')
  }

  function changeQuery(value: string) {
    // A comma ends a tag, like Enter.
    if (value.includes(',')) {
      const parts = value.split(',')
      const rest = parts.pop() ?? ''
      setTags(current =>
        parts.reduce((acc, part) => addTag(acc, part, known), current)
      )
      setQuery(rest)
    } else {
      setQuery(value)
    }
  }

  function done() {
    onClose()
    onDone(addTag(tags, query, known))
  }

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('tags.title')}
      closeLabel={t('tags.close')}
    >
      {tags.length > 0 ?
        <View style={styles.chips}>
          {tags.map(tag => (
            <TagChip
              key={tag}
              tag={tag}
              onRemove={() =>
                setTags(current => current.filter(item => item !== tag))
              }
              removeLabel={t('tags.remove', { tag })}
            />
          ))}
        </View>
      : <Text variant="meta" color="textSecondary">
          {t('tags.none')}
        </Text>
      }

      <TextField
        label={t('tags.inputLabel')}
        placeholder={t('tags.inputPlaceholder')}
        value={query}
        onChangeText={changeQuery}
        onSubmitEditing={() => add(query)}
        // Enter adds the tag and keeps the keyboard up for the next one.
        submitBehavior="submit"
        maxLength={TAG_MAX_LENGTH + 1}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
        autoFocus
      />

      {suggestions.length > 0 || offerNew ?
        <View
          style={styles.suggestions}
          accessibilityLabel={t('tags.suggestions')}
        >
          {offerNew && typed ?
            <Suggestion
              label={t('tags.create', { tag: typed })}
              icon="add"
              onPress={() => add(typed)}
            />
          : null}
          {suggestions.map(tag => (
            <Suggestion
              key={tag}
              label={tag}
              icon="sell"
              onPress={() => add(tag)}
            />
          ))}
        </View>
      : null}

      <Button label={t('tags.done')} onPress={done} dismissesKeyboard />
    </Sheet>
  )
}

function Suggestion({
  label,
  icon,
  onPress,
}: {
  label: string
  icon: 'add' | 'sell'
  onPress: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.suggestion, pressed && styles.pressed]}
    >
      <Icon name={icon} color="textSecondary" size={20} />
      <Text numberOfLines={1} style={styles.suggestionText}>
        {label}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  suggestions: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
    paddingHorizontal: spacing.lg,
  },
  pressed: {
    backgroundColor: colors.background,
  },
  suggestionText: {
    flex: 1,
  },
})
