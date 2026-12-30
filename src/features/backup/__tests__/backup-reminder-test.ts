import * as Notifications from 'expo-notifications'

import {
  BACKUP_REMINDER_ID,
  backupReminderTrigger,
  ensureReminderPermission,
  isBackupReminder,
  scheduleBackupReminder,
} from '../services/backup-reminder'
import { DEFAULT_BACKUP_SETTINGS } from '../services/backup-settings'

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: {
    DAILY: 'daily',
    WEEKLY: 'weekly',
    MONTHLY: 'monthly',
  },
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
}))
const notifications = jest.mocked(Notifications)

const settings = {
  ...DEFAULT_BACKUP_SETTINGS,
  enabled: true,
  hour: 8,
  minute: 15,
}
const content = { title: 'Time to back up', body: 'Tap to back up' }

describe('backupReminderTrigger', () => {
  it('repeats daily, weekly or monthly at the chosen time', () => {
    expect(backupReminderTrigger(settings)).toEqual({
      type: 'daily',
      hour: 8,
      minute: 15,
      channelId: 'backup',
    })
    expect(
      backupReminderTrigger({ ...settings, frequency: 'weekly', weekday: 4 })
    ).toEqual({
      type: 'weekly',
      weekday: 4,
      hour: 8,
      minute: 15,
      channelId: 'backup',
    })
    expect(
      backupReminderTrigger({
        ...settings,
        frequency: 'monthly',
        dayOfMonth: 15,
      })
    ).toEqual({
      type: 'monthly',
      day: 15,
      hour: 8,
      minute: 15,
      channelId: 'backup',
    })
  })
})

describe('scheduleBackupReminder', () => {
  it('replaces the reminder with one for the new settings', async () => {
    await scheduleBackupReminder(settings, content)

    expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
      BACKUP_REMINDER_ID
    )
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
      identifier: BACKUP_REMINDER_ID,
      content: { ...content, data: { kind: 'backup-reminder' } },
      trigger: backupReminderTrigger(settings),
    })
  })

  it('only cancels it when backups are off', async () => {
    await scheduleBackupReminder({ ...settings, enabled: false }, content)

    expect(notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
      BACKUP_REMINDER_ID
    )
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled()
  })
})

describe('ensureReminderPermission', () => {
  const status = (granted: boolean, canAskAgain = true) =>
    ({ granted, canAskAgain }) as Awaited<
      ReturnType<typeof Notifications.getPermissionsAsync>
    >

  it('creates the channel, then asks only when needed', async () => {
    notifications.getPermissionsAsync.mockResolvedValue(status(false))
    notifications.requestPermissionsAsync.mockResolvedValue(status(true))

    await expect(ensureReminderPermission('Backup reminders')).resolves.toBe(
      true
    )
    expect(notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      'backup',
      {
        name: 'Backup reminders',
        importance: 3,
      }
    )
  })

  it("doesn't ask again when already allowed, or when Android won't show the prompt", async () => {
    notifications.getPermissionsAsync.mockResolvedValue(status(true))
    await expect(ensureReminderPermission('Backup reminders')).resolves.toBe(
      true
    )

    notifications.getPermissionsAsync.mockResolvedValue(status(false, false))
    await expect(ensureReminderPermission('Backup reminders')).resolves.toBe(
      false
    )
    expect(notifications.requestPermissionsAsync).not.toHaveBeenCalled()
  })
})

describe('isBackupReminder', () => {
  const notification = (data: Record<string, unknown>) =>
    ({
      request: { content: { data } },
    }) as unknown as Notifications.Notification

  it('recognizes the reminder by its data', () => {
    expect(isBackupReminder(notification({ kind: 'backup-reminder' }))).toBe(
      true
    )
    expect(isBackupReminder(notification({}))).toBe(false)
  })
})
