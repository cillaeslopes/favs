import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, placeholderColors, type PlaceholderColor } from '@/theme';

import { STAR_FILL_PATH, STAR_OUTLINE_PATH, STAR_VIEW_BOX } from './empty-image-paths';

export type EmptyImageProps = Pick<
  ViewProps,
  'accessible' | 'accessibilityRole' | 'accessibilityLabel'
> & {
  /** Fill of the star. */
  color: PlaceholderColor;
  /** Must include the dimensions of the image it stands in for. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Stand-in for a missing image: the Favs star (assets/images/empty.svg) in a given color. */
export function EmptyImage({ color, style, testID, ...a11y }: EmptyImageProps) {
  return (
    <View style={[styles.container, style]} testID={testID} {...a11y}>
      <Svg viewBox={STAR_VIEW_BOX} width="60%" height="60%">
        <Path d={STAR_FILL_PATH} fill={placeholderColors[color]} />
        <Path d={STAR_OUTLINE_PATH} fill={colors.accent} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
});
