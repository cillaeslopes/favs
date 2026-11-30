import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  BACKUP_SETTINGS_STORAGE_KEY,
  DEFAULT_BACKUP_SETTINGS,
  loadBackupSettings,
  parseBackupSettings,
  saveBackupSettings,
} from '../services/backup-settings';

describe('backup settings', () => {
  beforeEach(() => AsyncStorage.clear());

  it('start off, every day at 21:00', async () => {
    expect(await loadBackupSettings()).toEqual(DEFAULT_BACKUP_SETTINGS);
    expect(DEFAULT_BACKUP_SETTINGS).toMatchObject({
      enabled: false,
      frequency: 'daily',
      hour: 21,
      minute: 0,
    });
  });

  it('are saved and read back', async () => {
    const settings = {
      ...DEFAULT_BACKUP_SETTINGS,
      enabled: true,
      frequency: 'weekly' as const,
      weekday: 6,
      hour: 7,
      minute: 30,
      lastBackupAt: '2026-11-30T10:00:00.000Z',
    };
    await saveBackupSettings(settings);

    expect(await loadBackupSettings()).toEqual(settings);
  });

  it('repair what they can: invalid values take their default', () => {
    expect(
      parseBackupSettings({
        enabled: 'yes',
        frequency: 'hourly',
        hour: 24,
        minute: 7.5,
        weekday: 0,
        dayOfMonth: 31,
        lastBackupAt: 'yesterday',
      }),
    ).toEqual(DEFAULT_BACKUP_SETTINGS);
    expect(parseBackupSettings({ enabled: true, dayOfMonth: 28 })).toEqual({
      ...DEFAULT_BACKUP_SETTINGS,
      enabled: true,
      dayOfMonth: 28,
    });
  });

  it('fall back to the defaults when stored data is unreadable', async () => {
    await AsyncStorage.setItem(BACKUP_SETTINGS_STORAGE_KEY, '{not json');

    expect(await loadBackupSettings()).toEqual(DEFAULT_BACKUP_SETTINGS);
  });
});
