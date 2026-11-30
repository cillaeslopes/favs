/** How often the backup reminder comes. */
export type BackupFrequency = 'daily' | 'weekly' | 'monthly';

export const BACKUP_FREQUENCIES: readonly BackupFrequency[] = ['daily', 'weekly', 'monthly'];

export type BackupSettings = {
  /** Scheduled backups on: a reminder notification at the chosen time. */
  enabled: boolean;
  frequency: BackupFrequency;
  /** Time of the reminder, local (0–23, 0–59). */
  hour: number;
  minute: number;
  /** For weekly backups: 1 = Sunday … 7 = Saturday (the notifications API's numbering). */
  weekday: number;
  /** For monthly backups: 1–28, so the day exists every month. */
  dayOfMonth: number;
  /** When the last backup file was made (ISO 8601). Saving it is up to the user's choice. */
  lastBackupAt?: string;
};
