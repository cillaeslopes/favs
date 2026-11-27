import { getDocumentAsync } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

/**
 * Writes an export to the cache and opens the system share sheet, where the user can save it to
 * their files or drive, or send it. Rejects if writing or sharing fails.
 */
export async function shareExportFile(
  contents: string,
  name: string,
  dialogTitle: string,
): Promise<void> {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(contents);
  await shareAsync(file.uri, { mimeType: 'application/json', dialogTitle });
}

/**
 * Opens the system file picker for an export file and resolves with its text, or null if the
 * user cancels. Any file can be picked: Android doesn't always label JSON files as JSON, so the
 * contents are checked instead. Rejects if the file can't be read.
 */
export async function pickImportFile(): Promise<string | null> {
  const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  return new File(asset.uri).text();
}
