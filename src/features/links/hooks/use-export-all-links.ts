import { useCollections } from '@/features/collections'

import { getRecentLinks } from '../services/get-recent-links'
import { shareExportFile } from '../services/links-file'
import { buildExport } from '../services/links-transfer'
import { useLinks } from './use-links'

/**
 * Exports every link (newest first), with its collections and their groups, in the export file
 * format (`.fav`, see `links-transfer`), and opens the share sheet to save or send it. For
 * backups. Resolves when the share sheet closes; rejects if writing or sharing fails.
 */
export function useExportAllLinks() {
  const { links } = useLinks()
  const { collections, groups } = useCollections()

  return async function exportAllLinks(
    fileName: string,
    dialogTitle: string
  ): Promise<void> {
    const contents = JSON.stringify(
      buildExport(getRecentLinks(links), collections, groups),
      null,
      2
    )
    await shareExportFile(contents, fileName, dialogTitle)
  }
}
