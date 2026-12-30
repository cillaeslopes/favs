import * as Notifications from 'expo-notifications'
import { router } from 'expo-router'
import { useEffect } from 'react'

import { isBackupReminder } from '../services/backup-reminder'

// A reminder that comes while the app is open still shows, like any other notification.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
})

function openBackup(response: Notifications.NotificationResponse | null) {
  if (!response || !isBackupReminder(response.notification)) {
    return
  }
  // Handled: don't open it again on the next start.
  Notifications.clearLastNotificationResponse()
  router.push({ pathname: '/backup', params: { now: '1' } })
}

/**
 * Tapping the backup reminder opens the Backup screen and starts a backup, whether the tap
 * launched the app or reached it while running. Use once, in the root layout; `ready` once the
 * navigator is shown (navigating before that fails).
 */
export function useBackupReminderResponse(ready: boolean) {
  useEffect(() => {
    if (!ready) {
      return
    }
    openBackup(Notifications.getLastNotificationResponse())
    const subscription =
      Notifications.addNotificationResponseReceivedListener(openBackup)
    return () => subscription.remove()
  }, [ready])
}
