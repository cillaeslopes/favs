import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui';
import { collectionColors, radius, type CollectionColor } from '@/theme';

export type CollectionIconProps = {
  icon: IconName;
  color: CollectionColor;
  /** Side of the square, in dp. */
  size?: number;
};

/** A collection's icon: white symbol on a rounded square in the collection's color. */
export function CollectionIcon({ icon, color, size = 44 }: CollectionIconProps) {
  return (
    <View
      style={[styles.box, { width: size, height: size, backgroundColor: collectionColors[color] }]}>
      <Icon name={icon} color="onPrimary" size={Math.round(size / 2)} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
