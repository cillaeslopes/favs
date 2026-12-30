import { useTranslation } from 'react-i18next'
import { Alert } from 'react-native'

import { useCollections } from '@/features/collections'

import { getRecentLinks } from '../services/get-recent-links'
import { pickImportFile, shareExportFile } from '../services/links-file'
import {
  buildExport,
  exportFileName,
  parseImport,
} from '../services/links-transfer'
import { useLinks } from './use-links'

/**
 * Export and import of links as a JSON file (see `links-transfer`). Both explain failures and
 * results with alerts.
 */
export function useLinkTransfer() {
  const { t } = useTranslation('home')
  const { links, importLinks } = useLinks()
  const { collections, groups, reloadCollections } = useCollections()

  /** Exports these links (newest first) and opens the share sheet. */
  async function exportLinks(ids: ReadonlySet<string>) {
    const selected = getRecentLinks(links.filter(link => ids.has(link.id)))
    const contents = JSON.stringify(
      buildExport(selected, collections, groups),
      null,
      2
    )
    try {
      await shareExportFile(
        contents,
        exportFileName(),
        t('transfer.export.dialogTitle')
      )
    } catch {
      Alert.alert(t('transfer.export.failed'))
    }
  }

  /** Asks for a file and adds its links, creating the collections they need. */
  async function importFromFile() {
    let text: string | null
    try {
      text = await pickImportFile()
    } catch {
      Alert.alert(t('transfer.import.unreadable'))
      return
    }
    if (text === null) {
      return
    }

    const entries = parseImport(text)
    if (entries === null) {
      Alert.alert(t('transfer.import.invalid'))
      return
    }

    try {
      const { imported, skipped } = await importLinks(entries)
      await reloadCollections()
      Alert.alert(
        t('transfer.import.doneTitle'),
        [
          imported > 0 ?
            t('transfer.import.added', { count: imported })
          : t('transfer.import.nothingNew'),
          skipped > 0 ? t('transfer.import.skipped', { count: skipped }) : null,
        ]
          .filter(Boolean)
          .join('\n')
      )
    } catch {
      Alert.alert(t('transfer.import.failed'))
    }
  }

  return { exportLinks, importFromFile }
}
