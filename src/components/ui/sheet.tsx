import type { ReactNode } from 'react'
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors, radius, spacing } from '@/theme'

import { Text } from './text'

export type SheetProps = {
  visible: boolean
  /** Called on backdrop tap and on the Android back button. */
  onClose: () => void
  title: string
  /** Accessibility label of the backdrop, which closes the sheet. */
  closeLabel: string
  children: ReactNode
}

/** Modal panel that slides up from the bottom, over a dimmed backdrop. */
export function Sheet({
  visible,
  onClose,
  title,
  closeLabel,
  children,
}: SheetProps) {
  const insets = useSafeAreaInsets()

  return (
    <Modal
      visible={visible}
      onRequestClose={onClose}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
    >
      {/* Edge-to-edge: the window doesn't resize for the keyboard, so lift the panel instead. */}
      <KeyboardAvoidingView behavior="padding" style={styles.root}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
        />
        <View
          style={[styles.panel, { paddingBottom: insets.bottom + spacing.xl }]}
          accessibilityViewIsModal
        >
          <Text variant="subtitle" accessibilityRole="header">
            {title}
          </Text>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.backdrop,
  },
  panel: {
    gap: spacing.lg,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    backgroundColor: colors.surface,
  },
})
