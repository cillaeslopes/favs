import { SymbolView, type AndroidSymbol } from 'expo-symbols';
import type { StyleProp, ViewStyle } from 'react-native';

import { colors, type ColorToken } from '@/theme';

export type IconName = AndroidSymbol;

export type IconProps = {
  /** Material Symbols name, e.g. `search`, `add`, `chevron_right`. */
  name: IconName;
  size?: number;
  color?: ColorToken;
  style?: StyleProp<ViewStyle>;
};

/**
 * App icon. Renders Material Symbols through expo-symbols (pure JS on Android, works in Expo Go).
 * The icon font is preloaded with the app fonts (see `fontAssets`).
 *
 * Decorative by default: give the surrounding pressable an accessibilityLabel instead.
 */
export function Icon({ name, size = 24, color = 'text', style }: IconProps) {
  return (
    <SymbolView
      // A plain string is treated as an SF Symbol and renders only on iOS: pass the Android name.
      name={{ android: name }}
      size={size}
      tintColor={colors[color]}
      style={style}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
