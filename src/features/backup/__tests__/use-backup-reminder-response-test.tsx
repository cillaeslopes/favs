import { renderHook } from '@testing-library/react-native'
import * as Notifications from 'expo-notifications'
import { router } from 'expo-router'

import { useBackupReminderResponse } from '../hooks/use-backup-reminder-response'

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getLastNotificationResponse: jest.fn(),
  clearLastNotificationResponse: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(() => ({
    remove: jest.fn(),
  })),
}))
const notifications = jest.mocked(Notifications)

const response = (kind?: string) =>
  ({
    notification: { request: { content: { data: kind ? { kind } : {} } } },
  }) as unknown as Notifications.NotificationResponse

describe('useBackupReminderResponse', () => {
  let push: jest.SpyInstance
  beforeEach(() => {
    push = jest.spyOn(router, 'push').mockImplementation(() => {})
  })
  afterEach(() => jest.restoreAllMocks())

  it('opens the Backup screen to back up when the reminder launched the app', async () => {
    notifications.getLastNotificationResponse.mockReturnValue(
      response('backup-reminder')
    )

    await renderHook(() => useBackupReminderResponse(true))

    expect(push).toHaveBeenCalledWith({
      pathname: '/backup',
      params: { now: '1' },
    })
    expect(notifications.clearLastNotificationResponse).toHaveBeenCalled()
  })

  it('opens it when the reminder is tapped while the app runs, but not for other notifications', async () => {
    notifications.getLastNotificationResponse.mockReturnValue(null)
    await renderHook(() => useBackupReminderResponse(true))
    const listener =
      notifications.addNotificationResponseReceivedListener.mock.calls[0]?.[0]

    listener?.(response('something-else'))
    expect(push).not.toHaveBeenCalled()
    listener?.(response('backup-reminder'))
    expect(push).toHaveBeenCalledTimes(1)
  })

  it('waits until the app is ready to navigate', async () => {
    notifications.getLastNotificationResponse.mockReturnValue(
      response('backup-reminder')
    )

    await renderHook(() => useBackupReminderResponse(false))

    expect(push).not.toHaveBeenCalled()
  })
})
