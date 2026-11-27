import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Sheet, TextField } from '@/components/ui';
import { spacing } from '@/theme';

export type ImageSourceSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** Uses a web image link. Returns false if it isn't a valid link, to show an error. */
  onChooseLink: (url: string) => boolean;
  /** Opens the device's photo picker. The sheet closes first. */
  onChooseFromDevice: () => void;
};

/** Lets the user change a link's image: paste an image link, or upload one from the device. */
export function ImageSourceSheet({
  visible,
  onClose,
  onChooseLink,
  onChooseFromDevice,
}: ImageSourceSheetProps) {
  const { t } = useTranslation('addLink');
  const [step, setStep] = useState<'choose' | 'link'>('choose');
  const [imageLink, setImageLink] = useState('');
  const [invalid, setInvalid] = useState(false);

  function close() {
    setStep('choose');
    setImageLink('');
    setInvalid(false);
    onClose();
  }

  function submitImageLink() {
    if (onChooseLink(imageLink)) {
      close();
    } else {
      setInvalid(true);
    }
  }

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={t('image.sheetTitle')}
      closeLabel={t('image.close')}>
      {step === 'choose' ? (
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
              close();
              onChooseFromDevice();
            }}
          />
        </View>
      ) : (
        <View style={styles.actions}>
          <TextField
            label={t('image.linkLabel')}
            placeholder={t('image.linkPlaceholder')}
            value={imageLink}
            onChangeText={(value) => {
              setImageLink(value);
              setInvalid(false);
            }}
            onSubmitEditing={submitImageLink}
            error={invalid ? t('image.linkInvalid') : undefined}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            autoFocus
          />
          <Button label={t('image.useLink')} onPress={submitImageLink} />
          <Button variant="secondary" label={t('image.back')} onPress={() => setStep('choose')} />
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: spacing.md,
  },
});
