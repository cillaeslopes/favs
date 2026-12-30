import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  type Notification,
  type SchedulableNotificationTriggerInput,
} from 'expo-notifications'

import type { BackupSettings } from '../types'

/** The one scheduled reminder: scheduling again replaces it. */
export const BACKUP_REMINDER_ID = 'favs-backup-reminder'
/** Marks the reminder, to recognize a tap on it. */
export const BACKUP_REMINDER_KIND = 'backup-reminder'
const CHANNEL_ID = 'backup'

/** When the reminder repeats, as a notification trigger. */
export function backupReminderTrigger(
  settings: BackupSettings
): SchedulableNotificationTriggerInput {
  const { frequency, hour, minute } = settings
  const channelId = CHANNEL_ID
  switch (frequency) {
    case 'weekly':
      return {
        type: SchedulableTriggerInputTypes.WEEKLY,
        weekday: settings.weekday,
        hour,
        minute,
        channelId,
      }
    case 'monthly':
      return {
        type: SchedulableTriggerInputTypes.MONTHLY,
        day: settings.dayOfMonth,
        hour,
        minute,
        channelId,
      }
    default:
      return {
        type: SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId,
      }
  }
}

/** True when the tapped notification is the backup reminder. */
export function isBackupReminder(notification: Notification): boolean {
  return notification.request.content.data?.kind === BACKUP_REMINDER_KIND
}

/**
 * Asks for permission to show notifications (once; Android 13+ shows a prompt), creating the
 * reminder's channel first, which Android needs before it can ask. Resolves with whether
 * notifications are allowed.
 */
export async function ensureReminderPermission(
  channelName: string
): Promise<boolean> {
  await setNotificationChannelAsync(CHANNEL_ID, {
    name: channelName,
    importance: AndroidImportance.DEFAULT,
  })
  const current = await getPermissionsAsync()
  if (current.granted) {
    return true
  }
  if (!current.canAskAgain) {
    return false
  }
  return (await requestPermissionsAsync()).granted
}

/**
 * Replaces the scheduled reminder to match the settings: none when backups are off. Android
 * keeps it across restarts.
 */
export async function scheduleBackupReminder(
  settings: BackupSettings,
  content: { title: string; body: string }
): Promise<void> {
  await cancelScheduledNotificationAsync(BACKUP_REMINDER_ID)
  if (!settings.enabled) {
    return
  }
  await scheduleNotificationAsync({
    identifier: BACKUP_REMINDER_ID,
    content: { ...content, data: { kind: BACKUP_REMINDER_KIND } },
    trigger: backupReminderTrigger(settings),
  })
}
