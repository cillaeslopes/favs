import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { spacing } from '@/theme';

type ComingSoonProps = {
  /** Omit when the screen already shows its title in a header. */
  title?: string;
  topInset?: number;
};

/** Minimal body for routes that exist for navigation but aren't designed yet. */
export function ComingSoon({ title, topInset = 0 }: ComingSoonProps) {
  const { t } = useTranslation();

  return (
    <View style={[styles.container, { paddingTop: topInset + spacing.xl }]}>
      {title ? (
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      <Text color="textSecondary">{t('comingSoon.body')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
});
