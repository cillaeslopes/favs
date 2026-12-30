import { File, Paths } from 'expo-file-system'
import { shareAsync } from 'expo-sharing'

/**
 * Writes an export to the cache and opens the system share sheet, where the user can save it to
 * their files or drive, or send it. Rejects if writing or sharing fails.
 */
export async function shareExportFile(
  contents: string,
  name: string,
  dialogTitle: string
): Promise<void> {
  const file = new File(Paths.cache, name)
  if (file.exists) {
    file.delete()
  }
  file.create()
  await file.write(contents)
  // A generic type, not JSON: apps that save shared files may otherwise add `.json` to the name.
  await shareAsync(file.uri, {
    mimeType: 'application/octet-stream',
    dialogTitle,
  })
}

/**
 * Opens the system file picker for an export file and resolves with its text, or null if the
 * user cancels. Any file can be picked: Android doesn't know the `.fav` extension (nor always
 * labels JSON as JSON), so the contents are checked instead. Older `.json` exports still work. The file is read
 * where it is (Storage Access Framework), with no copy. Rejects if it can't be read.
 */
export async function pickImportFile(): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: '*/*' })
  if (picked.canceled) {
    return null
  }
  return picked.result.text()
}
