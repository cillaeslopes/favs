import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { exportFileName, useExportAllLinks } from '@/features/links'

import {
  ensureReminderPermission,
  scheduleBackupReminder,
} from '../services/backup-reminder'
import {
  DEFAULT_BACKUP_SETTINGS,
  loadBackupSettings,
  saveBackupSettings,
} from '../services/backup-settings'
import type { BackupSettings } from '../types'

export type BackupChangeResult = 'saved' | 'notificationsBlocked' | 'failed'

/**
 * The backup settings and actions:
 * - `backUpNow` makes the backup file (every link, with collections and groups, as a `.fav`
 *   export) and opens the share sheet, where the user saves it to Google Drive or elsewhere.
 * - `change` saves settings and reschedules the reminder notification that, at the chosen time,
 *   opens the app to back up. Turning backups on asks for permission to notify.
 */
export function useBackup() {
  const { t } = useTranslation('backup')
  const exportAllLinks = useExportAllLinks()
  const [settings, setSettings] = useState<BackupSettings>(
    DEFAULT_BACKUP_SETTINGS
  )
  const [loaded, setLoaded] = useState(false)
  const [backingUp, setBackingUp] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      let stored = DEFAULT_BACKUP_SETTINGS
      try {
        stored = await loadBackupSettings()
      } catch {
        // Keep the defaults.
      }
      if (!active) {
        return
      }
      setSettings(stored)
      setLoaded(true)
    }
    load()
    return () => {
      active = false
    }
  }, [])

  async function change(
    patch: Partial<BackupSettings>
  ): Promise<BackupChangeResult> {
    const next = { ...settings, ...patch }
    try {
      if (next.enabled && !settings.enabled) {
        const allowed = await ensureReminderPermission(t('reminder.channel'))
        if (!allowed) {
          return 'notificationsBlocked'
        }
      }
      await scheduleBackupReminder(next, {
        title: t('reminder.title'),
        body: t('reminder.body'),
      })
      await saveBackupSettings(next)
      setSettings(next)
      return 'saved'
    } catch {
      return 'failed'
    }
  }

  /** Resolves with whether the backup file was made and handed to the share sheet. */
  async function backUpNow(): Promise<boolean> {
    if (backingUp) {
      return false
    }
    setBackingUp(true)
    try {
      const now = new Date()
      await exportAllLinks(exportFileName(now, 'favs-backup'), t('shareTitle'))
      const next = { ...settings, lastBackupAt: now.toISOString() }
      setSettings(next)
      try {
        await saveBackupSettings(next)
      } catch {
        // The backup is made even if remembering its date fails.
      }
      return true
    } catch {
      return false
    } finally {
      setBackingUp(false)
    }
  }

  return { settings, loaded, backingUp, change, backUpNow }
}
