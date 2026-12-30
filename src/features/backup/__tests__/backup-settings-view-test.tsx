import AsyncStorage from '@react-native-async-storage/async-storage'
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import * as Notifications from 'expo-notifications'
import { shareAsync } from 'expo-sharing'
import { Alert, Linking } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import {
  CollectionsProvider,
  mockCollections,
  mockGroups,
} from '@/features/collections'
import { LinksProvider, type SavedLink } from '@/features/links'
import { i18n } from '@/i18n'

import { BackupSettingsView } from '../components/backup-settings-view'
import {
  loadBackupSettings,
  saveBackupSettings,
} from '../services/backup-settings'

// Native sides (files and share sheet, notifications, the time dialog): the tests stand in for them.
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }))
// The backup file: written to the cache, then shared. `mockWritten` keeps each file's contents.
const mockWritten = new Map<string, string>()
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  File: class {
    uri: string
    exists = false
    constructor(directory: string, name: string) {
      this.uri = `${directory}/${name}`
    }
    create() {}
    delete() {}
    async write(contents: string) {
      mockWritten.set(this.uri, contents)
    }
  },
}))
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
jest.mock('@react-native-community/datetimepicker', () => ({
  DateTimePickerAndroid: { open: jest.fn() },
}))
const share = jest.mocked(shareAsync)
const notifications = jest.mocked(Notifications)
const openPicker = jest.mocked(DateTimePickerAndroid.open)

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

const links: SavedLink[] = [
  {
    id: 'l1',
    title: 'Sourdough',
    url: 'https://example.com/sourdough',
    tags: ['baking'],
    collectionIds: ['c1'],
    createdAt: '2026-11-20T09:00:00.000Z',
  },
  {
    id: 'l2',
    title: 'Beach guide',
    url: 'https://example.com/beach',
    tags: [],
    createdAt: '2026-11-21T09:00:00.000Z',
  },
]

type Permission = Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>
const permission = (granted: boolean, canAskAgain = true) =>
  ({ granted, canAskAgain }) as Permission

async function renderBackup(startNow = false) {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider
        initialData={{ collections: mockCollections, groups: mockGroups }}
      >
        <LinksProvider initialLinks={links}>
          <BackupSettingsView startNow={startNow} />
        </LinksProvider>
      </CollectionsProvider>
    </SafeAreaProvider>
  )
  // Settings load from storage.
  await screen.findByRole('switch', { name: 'Remind me to back up' })
}

const switchOn = () =>
  screen.getByRole('switch', { name: 'Remind me to back up' })

describe('<BackupSettingsView />', () => {
  beforeEach(async () => {
    mockWritten.clear()
    await AsyncStorage.clear()
    await i18n.changeLanguage('en')
    notifications.getPermissionsAsync.mockResolvedValue(permission(true))
  })
  afterEach(() => jest.restoreAllMocks())

  it('backs up every link with its collections and groups, as a .fav export', async () => {
    jest.useFakeTimers({
      now: new Date(2026, 10, 30, 10, 0),
      doNotFake: ['nextTick', 'setImmediate'],
    })
    await renderBackup()
    expect(screen.getByText('No backups yet.')).toBeTruthy()

    await fireEvent.press(screen.getByRole('button', { name: 'Back up now' }))

    await waitFor(() => expect(share).toHaveBeenCalled())
    const [uri, options] = share.mock.calls[0] ?? []
    expect(uri).toBe('file:///cache/favs-backup-2026-11-30.fav')
    expect(options).toEqual(
      expect.objectContaining({ dialogTitle: 'Save your Favs backup' })
    )
    const contents = mockWritten.get(uri ?? '')
    expect(JSON.parse(contents ?? '')).toEqual([
      expect.objectContaining({ title: 'Beach guide' }),
      expect.objectContaining({
        title: 'Sourdough',
        collections: [
          {
            name: 'Recipes to try',
            icon: 'utensils',
            color: 'red',
            group: 'Weekend',
          },
        ],
      }),
    ])
    expect(await screen.findByText(/^Last backup: /)).toBeTruthy()
    expect((await loadBackupSettings()).lastBackupAt).toBe(
      new Date(2026, 10, 30, 10, 0).toISOString()
    )
    jest.useRealTimers()
  })

  it('explains when the backup fails', async () => {
    share.mockRejectedValueOnce(new Error('disk full'))
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    await renderBackup()

    await fireEvent.press(screen.getByRole('button', { name: 'Back up now' }))

    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith("Couldn't make the backup. Try again.")
    )
    expect(screen.getByText('No backups yet.')).toBeTruthy()
  })

  it('backs up right away when opened from the reminder', async () => {
    await renderBackup(true)

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1))
  })

  it('schedules a daily reminder when turned on, asking to notify', async () => {
    notifications.getPermissionsAsync.mockResolvedValue(permission(false))
    notifications.requestPermissionsAsync.mockResolvedValue(permission(true))
    await renderBackup()

    await fireEvent(switchOn(), 'valueChange', true)

    await waitFor(() => expect(switchOn()).toHaveProp('value', true))
    expect(notifications.requestPermissionsAsync).toHaveBeenCalled()
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        trigger: { type: 'daily', hour: 21, minute: 0, channelId: 'backup' },
      })
    )
    expect((await loadBackupSettings()).enabled).toBe(true)
  })

  it("stays off and explains when notifications aren't allowed", async () => {
    notifications.getPermissionsAsync.mockResolvedValue(
      permission(false, false)
    )
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue()
    await renderBackup()

    await fireEvent(switchOn(), 'valueChange', true)

    await waitFor(() => expect(alert).toHaveBeenCalled())
    expect(alert.mock.calls[0]?.[0]).toBe('Notifications are off')
    expect(switchOn()).toHaveProp('value', false)
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled()
    await alert.mock.calls[0]?.[2]
      ?.find(button => button.text === 'Open settings')
      ?.onPress?.()
    expect(openSettings).toHaveBeenCalled()
  })

  it('changes how often, the day and the time, and reschedules each time', async () => {
    await saveBackupSettings({ ...(await loadBackupSettings()), enabled: true })
    await renderBackup()

    await fireEvent.press(screen.getByRole('radio', { name: 'Every week' }))
    await waitFor(() =>
      expect(screen.getByRole('radio', { name: 'Friday' })).toBeTruthy()
    )
    await fireEvent.press(screen.getByRole('radio', { name: 'Friday' }))
    await waitFor(() =>
      expect(notifications.scheduleNotificationAsync).toHaveBeenLastCalledWith(
        expect.objectContaining({
          trigger: expect.objectContaining({ type: 'weekly', weekday: 6 }),
        })
      )
    )

    await fireEvent.press(screen.getByRole('radio', { name: 'Every month' }))
    expect(await screen.findByText('Day 1')).toBeTruthy()
    await fireEvent(
      screen.getByRole('adjustable', { name: 'Day of the month' }),
      'accessibilityAction',
      {
        nativeEvent: { actionName: 'increment' },
      }
    )
    expect(await screen.findByText('Day 2')).toBeTruthy()

    await fireEvent.press(screen.getByRole('button', { name: /^Time: / }))
    const { onChange } = openPicker.mock.calls[0]?.[0] ?? {}
    await onChange?.(
      { type: 'set', nativeEvent: { timestamp: 0, utcOffset: 0 } },
      new Date(2026, 0, 1, 7, 45)
    )
    await waitFor(() =>
      expect(notifications.scheduleNotificationAsync).toHaveBeenLastCalledWith(
        expect.objectContaining({
          trigger: {
            type: 'monthly',
            day: 2,
            hour: 7,
            minute: 45,
            channelId: 'backup',
          },
        })
      )
    )
    expect(await loadBackupSettings()).toMatchObject({
      frequency: 'monthly',
      dayOfMonth: 2,
      hour: 7,
      minute: 45,
    })
  })
})
