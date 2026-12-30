import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button, Icon, Text } from '@/components/ui'
import { colors, radius, spacing } from '@/theme'

import { useBackup } from '../hooks/use-backup'
import { BACKUP_FREQUENCIES, type BackupSettings } from '../types'

/** A known Sunday: weekday `n` (1 = Sunday) is `n - 1` days after it. For weekday names only. */
const SUNDAY = new Date(2024, 0, 7)
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const
const MIN_DAY = 1
const MAX_DAY = 28

const weekdayDate = (weekday: number) =>
  new Date(
    SUNDAY.getFullYear(),
    SUNDAY.getMonth(),
    SUNDAY.getDate() + weekday - 1
  )

const timeDate = ({
  hour,
  minute,
}: Pick<BackupSettings, 'hour' | 'minute'>) => {
  const date = new Date()
  date.setHours(hour, minute, 0, 0)
  return date
}

export type BackupSettingsViewProps = {
  /** Start a backup as soon as the screen is ready (e.g. opened from the reminder). */
  startNow?: boolean
}

/**
 * The Backup screen: make a backup now, and schedule a reminder (daily, weekly or monthly, at a
 * chosen time) that opens Favs to make one. A backup is a `.fav` export of every link with its
 * collections and groups, handed to the share sheet so the user saves it to Google Drive.
 */
export function BackupSettingsView({
  startNow = false,
}: BackupSettingsViewProps) {
  const { t } = useTranslation('backup')
  const insets = useSafeAreaInsets()
  const { settings, loaded, backingUp, change, backUpNow } = useBackup()
  const started = useRef(false)

  async function backUp() {
    if (!(await backUpNow())) {
      Alert.alert(t('now.failed'))
    }
  }

  // Opened from the reminder: back up once, as soon as the settings are loaded.
  useEffect(() => {
    if (!startNow || !loaded || started.current) {
      return
    }
    started.current = true
    void backUp()
  })

  async function update(patch: Partial<BackupSettings>) {
    const result = await change(patch)
    if (result === 'notificationsBlocked') {
      Alert.alert(t('schedule.blockedTitle'), t('schedule.blockedMessage'), [
        { text: t('schedule.notNow'), style: 'cancel' },
        {
          text: t('schedule.openSettings'),
          onPress: () => void Linking.openSettings(),
        },
      ])
    } else if (result === 'failed') {
      Alert.alert(t('schedule.failed'))
    }
  }

  function pickTime() {
    DateTimePickerAndroid.open({
      value: timeDate(settings),
      mode: 'time',
      onChange: (event, date) => {
        if (event.type !== 'set' || !date) {
          return
        }
        void update({ hour: date.getHours(), minute: date.getMinutes() })
      },
    })
  }

  const time = t('time', {
    time: timeDate(settings),
    formatParams: { time: { timeStyle: 'short' } },
  })

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing.xl },
      ]}
    >
      <View style={styles.section}>
        <Text color="textSecondary">{t('intro')}</Text>
        <Text
          variant="meta"
          color="textSecondary"
          accessibilityLiveRegion="polite"
        >
          {settings.lastBackupAt ?
            t('last', {
              date: new Date(settings.lastBackupAt),
              formatParams: {
                date: { dateStyle: 'medium', timeStyle: 'short' },
              },
            })
          : t('never')}
        </Text>
        <Button
          icon="cloud_upload"
          label={t('now.button')}
          onPress={() => void backUp()}
          disabled={backingUp}
        />
      </View>

      <View style={styles.section}>
        <Text variant="subtitle" accessibilityRole="header">
          {t('schedule.title')}
        </Text>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>{t('schedule.enabled')}</Text>
          <Switch
            value={settings.enabled}
            onValueChange={enabled => void update({ enabled })}
            disabled={!loaded}
            accessibilityLabel={t('schedule.enabled')}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor={colors.surface}
          />
        </View>
        <Text variant="meta" color="textSecondary">
          {t('schedule.explanation')}
        </Text>

        {settings.enabled ?
          <>
            <View style={styles.group}>
              <Text variant="meta" color="textSecondary">
                {t('schedule.frequencyLabel')}
              </Text>
              <View style={styles.choices} accessibilityRole="radiogroup">
                {BACKUP_FREQUENCIES.map(frequency => (
                  <Choice
                    key={frequency}
                    label={t(`schedule.frequency.${frequency}`)}
                    checked={settings.frequency === frequency}
                    onPress={() => void update({ frequency })}
                  />
                ))}
              </View>
            </View>

            {settings.frequency === 'weekly' ?
              <View style={styles.group}>
                <Text variant="meta" color="textSecondary">
                  {t('schedule.weekdayLabel')}
                </Text>
                <View style={styles.choices} accessibilityRole="radiogroup">
                  {WEEKDAYS.map(weekday => (
                    <Choice
                      key={weekday}
                      // Weekday names follow the current language.
                      label={t('weekday', {
                        date: weekdayDate(weekday),
                        formatParams: { date: { weekday: 'short' } },
                      })}
                      accessibilityLabel={t('weekday', {
                        date: weekdayDate(weekday),
                        formatParams: { date: { weekday: 'long' } },
                      })}
                      checked={settings.weekday === weekday}
                      onPress={() => void update({ weekday })}
                    />
                  ))}
                </View>
              </View>
            : null}

            {settings.frequency === 'monthly' ?
              <View style={styles.group}>
                <Text variant="meta" color="textSecondary">
                  {t('schedule.dayLabel')}
                </Text>
                <View
                  style={styles.stepper}
                  accessible
                  accessibilityRole="adjustable"
                  accessibilityLabel={t('schedule.dayLabel')}
                  accessibilityValue={{
                    text: t('schedule.day', { day: settings.dayOfMonth }),
                  }}
                  accessibilityActions={[
                    { name: 'increment' },
                    { name: 'decrement' },
                  ]}
                  onAccessibilityAction={({ nativeEvent }) => {
                    const step = nativeEvent.actionName === 'increment' ? 1 : -1
                    const day = Math.min(
                      MAX_DAY,
                      Math.max(MIN_DAY, settings.dayOfMonth + step)
                    )
                    void update({ dayOfMonth: day })
                  }}
                >
                  <StepButton
                    icon="remove"
                    disabled={settings.dayOfMonth <= MIN_DAY}
                    onPress={() =>
                      void update({ dayOfMonth: settings.dayOfMonth - 1 })
                    }
                  />
                  <Text style={styles.stepperValue}>
                    {t('schedule.day', { day: settings.dayOfMonth })}
                  </Text>
                  <StepButton
                    icon="add"
                    disabled={settings.dayOfMonth >= MAX_DAY}
                    onPress={() =>
                      void update({ dayOfMonth: settings.dayOfMonth + 1 })
                    }
                  />
                </View>
              </View>
            : null}

            <View style={styles.group}>
              <Text variant="meta" color="textSecondary">
                {t('schedule.timeLabel')}
              </Text>
              <Pressable
                onPress={pickTime}
                accessibilityRole="button"
                accessibilityLabel={t('schedule.timeButton', { time })}
                style={({ pressed }) => [
                  styles.time,
                  pressed && styles.pressed,
                ]}
              >
                <Icon name="schedule" color="primary" />
                <Text>{time}</Text>
              </Pressable>
            </View>
          </>
        : null}
      </View>
    </ScrollView>
  )
}

function Choice({
  label,
  checked,
  onPress,
  accessibilityLabel,
}: {
  label: string
  checked: boolean
  onPress: () => void
  accessibilityLabel?: string
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.choice,
        checked && styles.choiceChecked,
        pressed && !checked && styles.pressed,
      ]}
    >
      <Text variant="label" color={checked ? 'onPrimary' : 'text'}>
        {label}
      </Text>
    </Pressable>
  )
}

function StepButton({
  icon,
  disabled,
  onPress,
}: {
  icon: 'add' | 'remove'
  disabled: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      // The stepper as a whole is adjustable for screen readers.
      accessible={false}
      importantForAccessibility="no"
      style={({ pressed }) => [
        styles.step,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Icon name={icon} color={disabled ? 'textSecondary' : 'primary'} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xxl,
    padding: spacing.xl,
  },
  section: {
    gap: spacing.md,
  },
  group: {
    gap: spacing.sm,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  switchLabel: {
    flex: 1,
  },
  choices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  choice: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  choiceChecked: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.md,
  },
  stepperValue: {
    minWidth: 72,
    textAlign: 'center',
  },
  step: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  time: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
})
