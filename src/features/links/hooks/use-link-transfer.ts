import { useTranslation } from 'react-i18next'
import { Alert } from 'react-native'

import { useCollections } from '@/features/collections'

import { getRecentLinks } from '../services/get-recent-links'
import { pickImportFile, shareExportFile } from '../services/links-file'
import {
  buildExport,
  collectionsToImport,
  exportFileName,
  parseImport,
  planImport,
} from '../services/links-transfer'
import { useLinks } from './use-links'

/**
 * Export and import of links as a JSON file (see `links-transfer`). Both explain failures and
 * results with alerts.
 */
export function useLinkTransfer() {
  const { t } = useTranslation('home')
  const { links, importLinks } = useLinks()
  const { collections, groups, importCollections } = useCollections()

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
      // Only entries that will be added need their collections.
      const { links: toAdd } = planImport(entries, links, () => undefined)
      const fresh = new Set(toAdd.map(link => link.url))
      const idFor = await importCollections(
        collectionsToImport(entries.filter(entry => fresh.has(entry.url)))
      )
      const plan = planImport(entries, links, idFor)
      await importLinks(plan.links)
      Alert.alert(
        t('transfer.import.doneTitle'),
        [
          plan.links.length > 0 ?
            t('transfer.import.added', { count: plan.links.length })
          : t('transfer.import.nothingNew'),
          plan.skipped > 0 ?
            t('transfer.import.skipped', { count: plan.skipped })
          : null,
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
