import { useLocalSearchParams } from 'expo-router';

import { BackupSettingsView } from '@/features/backup';

export default function BackupScreen() {
  // `now=1`: opened from the backup reminder, to back up right away.
  const { now } = useLocalSearchParams<{ now?: string }>();
  return <BackupSettingsView startNow={now === '1'} />;
}
