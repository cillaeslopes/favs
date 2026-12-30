import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { Button, Icon, Sheet, Text, TextField } from '@/components/ui'
import { colors, radius, spacing } from '@/theme'

import { useCollections } from '../hooks/use-collections'

const LIST_MAX_HEIGHT = 320

export type GroupPickerProps = {
  visible: boolean
  /** The current group; undefined = no group; null = none checked (e.g. several, mixed). */
  selectedGroupId: string | undefined | null
  onClose: () => void
  /** A group was picked or created (undefined = "No group"). The picker closes itself. */
  onSelect: (groupId: string | undefined) => void
}

/**
 * Sheet to put a collection in a group: pick an existing group (or none), or create one by name.
 * "Creating" a name that already exists just picks that group.
 * Mount it when it opens so it starts on the list each time.
 */
export function GroupPicker({
  visible,
  selectedGroupId,
  onClose,
  onSelect,
}: GroupPickerProps) {
  const { t } = useTranslation('collections')
  const { groups, addGroup } = useCollections()
  const [step, setStep] = useState<'choose' | 'create'>('choose')
  const [name, setName] = useState('')
  const [nameMissing, setNameMissing] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createFailed, setCreateFailed] = useState(false)

  function select(groupId: string | undefined) {
    onClose()
    onSelect(groupId)
  }

  async function create() {
    const trimmed = name.trim()
    if (!trimmed) {
      setNameMissing(true)
      return
    }
    if (creating) {
      return
    }
    setCreating(true)
    setCreateFailed(false)
    try {
      const group = await addGroup(trimmed)
      select(group.id)
    } catch {
      setCreateFailed(true)
    } finally {
      setCreating(false)
    }
  }

  const options = [{ id: undefined, name: t('groups.none') }, ...groups]

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={step === 'choose' ? t('groups.title') : t('groups.newTitle')}
      closeLabel={t('picker.close')}
    >
      {step === 'choose' ?
        <>
          <ScrollView style={styles.list}>
            {options.map(group => {
              const checked = group.id === selectedGroupId
              return (
                <Pressable
                  key={group.id ?? 'none'}
                  onPress={() => select(group.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked }}
                  accessibilityLabel={group.name}
                  style={({ pressed }) => [
                    styles.row,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.name} numberOfLines={1}>
                    {group.name}
                  </Text>
                  <Icon
                    name={
                      checked ?
                        'radio_button_checked'
                      : 'radio_button_unchecked'
                    }
                    color={checked ? 'primary' : 'textSecondary'}
                  />
                </Pressable>
              )
            })}
          </ScrollView>
          <Button
            variant="secondary"
            icon="add"
            label={t('groups.new')}
            onPress={() => setStep('create')}
          />
        </>
      : <View style={styles.actions}>
          <TextField
            label={t('groups.nameLabel')}
            placeholder={t('groups.namePlaceholder')}
            value={name}
            onChangeText={value => {
              setName(value)
              if (value.trim()) {
                setNameMissing(false)
              }
            }}
            onSubmitEditing={create}
            error={nameMissing ? t('groups.nameMissing') : undefined}
            maxLength={40}
            returnKeyType="done"
            autoFocus
          />
          {createFailed ?
            <Text
              variant="meta"
              color="danger"
              accessibilityLiveRegion="polite"
            >
              {t('groups.createFailed')}
            </Text>
          : null}
          <Button
            label={t('groups.create')}
            onPress={create}
            disabled={creating}
            dismissesKeyboard
          />
          <Button
            variant="secondary"
            label={t('groups.back')}
            onPress={() => setStep('choose')}
          />
        </View>
      }
    </Sheet>
  )
}

const styles = StyleSheet.create({
  list: {
    maxHeight: LIST_MAX_HEIGHT,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    minHeight: 48,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
  },
  pressed: {
    backgroundColor: colors.background,
  },
  name: {
    flex: 1,
  },
  actions: {
    gap: spacing.md,
  },
})
