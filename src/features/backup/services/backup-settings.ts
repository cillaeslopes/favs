import AsyncStorage from '@react-native-async-storage/async-storage'

import {
  BACKUP_FREQUENCIES,
  type BackupFrequency,
  type BackupSettings,
} from '../types'

export const BACKUP_SETTINGS_STORAGE_KEY = 'favs.backup'

/** Off until the user turns it on: every day at 21:00, Mondays for weekly, the 1st for monthly. */
export const DEFAULT_BACKUP_SETTINGS: BackupSettings = {
  enabled: false,
  frequency: 'daily',
  hour: 21,
  minute: 0,
  weekday: 2,
  dayOfMonth: 1,
}

const isInt = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= min &&
  value <= max

/**
 * Reads stored settings. Defensive: anything missing or invalid takes its default, and unreadable
 * data gives the defaults, so a bad value never breaks the Backup screen.
 */
export function parseBackupSettings(value: unknown): BackupSettings {
  if (typeof value !== 'object' || value === null) {
    return DEFAULT_BACKUP_SETTINGS
  }
  const v = value as Record<string, unknown>
  const d = DEFAULT_BACKUP_SETTINGS
  const lastBackupAt =
    (
      typeof v.lastBackupAt === 'string' &&
      !Number.isNaN(Date.parse(v.lastBackupAt))
    ) ?
      v.lastBackupAt
    : undefined
  return {
    enabled: typeof v.enabled === 'boolean' ? v.enabled : d.enabled,
    frequency:
      BACKUP_FREQUENCIES.includes(v.frequency as BackupFrequency) ?
        (v.frequency as BackupFrequency)
      : d.frequency,
    hour: isInt(v.hour, 0, 23) ? v.hour : d.hour,
    minute: isInt(v.minute, 0, 59) ? v.minute : d.minute,
    weekday: isInt(v.weekday, 1, 7) ? v.weekday : d.weekday,
    dayOfMonth: isInt(v.dayOfMonth, 1, 28) ? v.dayOfMonth : d.dayOfMonth,
    ...(lastBackupAt ? { lastBackupAt } : {}),
  }
}

export async function loadBackupSettings(): Promise<BackupSettings> {
  const stored = await AsyncStorage.getItem(BACKUP_SETTINGS_STORAGE_KEY)
  if (stored === null) {
    return DEFAULT_BACKUP_SETTINGS
  }
  try {
    return parseBackupSettings(JSON.parse(stored))
  } catch {
    return DEFAULT_BACKUP_SETTINGS
  }
}

/** Rejects if storage can't be written. */
export async function saveBackupSettings(
  settings: BackupSettings
): Promise<void> {
  await AsyncStorage.setItem(
    BACKUP_SETTINGS_STORAGE_KEY,
    JSON.stringify(settings)
  )
}
