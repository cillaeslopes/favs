import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { Text } from '@/components/ui';
import { spacing } from '@/theme';

import { useVersionLabel } from '../hooks/use-version-label';
import { getInstalledVersion } from '../services/installed-version';

export type VersionFooterProps = {
  /** Opens the About page. */
  onPress: () => void;
};

/** Subtle footer with the installed version (`Favs 1.0.0 (3)`) that opens the About page. */
export function VersionFooter({ onPress }: VersionFooterProps) {
  const { t } = useTranslation('about');
  const versionLabel = useVersionLabel();
  const [installed] = useState(getInstalledVersion);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={t('footerHint')}
      hitSlop={spacing.sm}
      style={({ pressed }) => [styles.footer, pressed && styles.pressed]}>
      <Text variant="meta" color="textSecondary">
        {t('footer', { version: versionLabel(installed) })}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  footer: {
    alignSelf: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  pressed: {
    opacity: 0.6,
  },
});
