import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'

import { Button, Sheet, TextField } from '@/components/ui'
import { spacing } from '@/theme'

export type ImageSourceSheetProps = {
  visible: boolean
  onClose: () => void
  /** Uses a web image link. Returns false if it isn't a valid link, to show an error. */
  onChooseLink: (url: string) => boolean
  /** Opens the device's photo picker. The sheet closes first. */
  onChooseFromDevice: () => void
  /** Opens the page to capture part of it. The sheet closes first. Omit when there's no page. */
  onCapturePage?: () => void
  /** Removes the current image. Omit when there's no image to remove. */
  onRemove?: () => void
}

/**
 * Lets the user change a link's image: an image link, a photo from the device, a capture of the
 * page, or none.
 */
export function ImageSourceSheet({
  visible,
  onClose,
  onChooseLink,
  onChooseFromDevice,
  onCapturePage,
  onRemove,
}: ImageSourceSheetProps) {
  const { t } = useTranslation('addLink')
  const [step, setStep] = useState<'choose' | 'link'>('choose')
  const [imageLink, setImageLink] = useState('')
  const [invalid, setInvalid] = useState(false)

  function close() {
    setStep('choose')
    setImageLink('')
    setInvalid(false)
    onClose()
  }

  function submitImageLink() {
    if (onChooseLink(imageLink)) {
      close()
    } else {
      setInvalid(true)
    }
  }

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={t('image.sheetTitle')}
      closeLabel={t('image.close')}
    >
      {step === 'choose' ?
        <View style={styles.actions}>
          <Button
            variant="secondary"
            icon="link"
            label={t('image.fromLink')}
            onPress={() => setStep('link')}
          />
          <Button
            variant="secondary"
            icon="upload"
            label={t('image.fromDevice')}
            onPress={() => {
              close()
              onChooseFromDevice()
            }}
          />
          {onCapturePage ?
            <Button
              variant="secondary"
              icon="screenshot_region"
              label={t('image.fromPage')}
              onPress={() => {
                close()
                onCapturePage()
              }}
            />
          : null}
          {onRemove ?
            <Button
              variant="secondary"
              icon="delete"
              label={t('image.remove')}
              onPress={() => {
                onRemove()
                close()
              }}
            />
          : null}
        </View>
      : <View style={styles.actions}>
          <TextField
            label={t('image.linkLabel')}
            placeholder={t('image.linkPlaceholder')}
            value={imageLink}
            onChangeText={value => {
              setImageLink(value)
              setInvalid(false)
            }}
            onSubmitEditing={submitImageLink}
            error={invalid ? t('image.linkInvalid') : undefined}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            autoFocus
          />
          <Button
            label={t('image.useLink')}
            onPress={submitImageLink}
            dismissesKeyboard
          />
          <Button
            variant="secondary"
            label={t('image.back')}
            onPress={() => setStep('choose')}
          />
        </View>
      }
    </Sheet>
  )
}

const styles = StyleSheet.create({
  actions: {
    gap: spacing.md,
  },
})
