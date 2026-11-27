import { Image, type ImageStyle } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp } from 'react-native';

import { colors } from '@/theme';

import { Icon } from './icon';

export type ImageWithFallbackProps = {
  /** Remote URL or a `require()`d local asset. Missing source shows the fallback. */
  source: string | number | undefined;
  /** Must include the dimensions: the fallback takes exactly the same box. */
  style: StyleProp<ImageStyle>;
  contentFit?: 'cover' | 'contain';
  /** Describes the image for screen readers. Omit for decorative images. */
  accessibilityLabel?: string;
  testID?: string;
};

/**
 * Image that never leaves an empty or broken box: when the source is missing or fails to load,
 * it renders a light purple placeholder with a centered icon, with the same size and shape.
 * The placeholder is temporary until the final fallback asset is provided.
 */
export function ImageWithFallback({
  source,
  style,
  contentFit = 'cover',
  accessibilityLabel,
  testID,
}: ImageWithFallbackProps) {
  // Remember which source failed, so a new source gets a fresh attempt.
  const [failedSource, setFailedSource] = useState<string | number | null>(null);
  const showFallback = source === undefined || source === failedSource;
  const a11y = accessibilityLabel
    ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel }
    : { accessible: false };

  if (showFallback) {
    return (
      <View style={[style, styles.fallback]} testID={testID && `${testID}-fallback`} {...a11y}>
        <Icon name="image" color="primary" size={28} />
      </View>
    );
  }

  return (
    <Image
      source={source}
      style={style}
      contentFit={contentFit}
      transition={150}
      onError={() => setFailedSource(source)}
      testID={testID}
      {...a11y}
    />
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
