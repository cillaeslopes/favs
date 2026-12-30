import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/ui'
import { spacing } from '@/theme'

import { useLinkTransfer } from '../hooks/use-link-transfer'
import { useLinks } from '../hooks/use-links'
import { ExportSheet } from './export-sheet'

/**
 * "Export" and "Import" buttons. Export opens a sheet to choose collections or links and shares a
 * JSON file; Import reads one (see `links-transfer` for the format).
 */
export function LinkTransferActions() {
  const { t } = useTranslation('home')
  const { links } = useLinks()
  const { exportLinks, importFromFile } = useLinkTransfer()
  const [exportOpen, setExportOpen] = useState(false)
  const [importing, setImporting] = useState(false)

  async function importLinks() {
    if (importing) {
      return
    }
    setImporting(true)
    try {
      await importFromFile()
    } finally {
      setImporting(false)
    }
  }

  return (
    <View style={styles.row}>
      <Button
        variant="secondary"
        icon="upload"
        label={t('transfer.export.button')}
        disabled={links.length === 0}
        onPress={() => setExportOpen(true)}
        style={styles.button}
      />
      <Button
        variant="secondary"
        icon="download"
        label={t('transfer.import.button')}
        disabled={importing}
        onPress={importLinks}
        style={styles.button}
      />

      {exportOpen ?
        <ExportSheet
          visible
          onClose={() => setExportOpen(false)}
          onExport={exportLinks}
        />
      : null}
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
})
