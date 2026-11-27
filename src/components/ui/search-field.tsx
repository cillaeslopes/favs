import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, radius, spacing, typography } from '@/theme';

import { Icon } from './icon';

export type SearchFieldProps = Omit<TextInputProps, 'style'> & {
  placeholder: string;
};

/** Rounded search input with a leading search icon. Behavior is up to the caller. */
export function SearchField({ placeholder, ...props }: SearchFieldProps) {
  return (
    <View style={styles.container}>
      <Icon name="search" color="textSecondary" size={22} />
      <TextInput
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        style={styles.input}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    // lineHeight is left out on purpose: on Android it misaligns single-line TextInput text.
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.text,
    paddingVertical: spacing.md,
  },
});
