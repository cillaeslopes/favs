import {
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors, radius, spacing } from '@/theme'

import { Icon, type IconName } from './icon'
import { Text } from './text'

export const MENU_WIDTH = 224
const ITEM_HEIGHT = 48
/** Space between the anchor point and the menu. */
const OFFSET = spacing.xs

export type MenuItem = {
  key: string
  label: string
  icon?: IconName
  /** Deletes or discards something: shown in the danger color. */
  destructive?: boolean
  onPress: () => void
}

/** A point in window coordinates, e.g. where the user tapped (`nativeEvent.pageX/pageY`). */
export type MenuAnchor = { x: number; y: number }

export type MenuProps = {
  visible: boolean
  onClose: () => void
  /** The menu's top-right corner goes here, flipped and clamped to stay on screen. */
  anchor: MenuAnchor
  items: MenuItem[]
  /** Accessibility label of the backdrop, which closes the menu. */
  closeLabel: string
}

/** Dropdown menu over a transparent backdrop. Picking an item closes the menu first. */
export function Menu({
  visible,
  onClose,
  anchor,
  items,
  closeLabel,
}: MenuProps) {
  const window = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const position = placeMenu(anchor, items.length, window, insets)

  return (
    <Modal
      visible={visible}
      onRequestClose={onClose}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
      />
      <View style={[styles.menu, position]} accessibilityRole="menu">
        {items.map(item => {
          const color = item.destructive ? 'danger' : 'text'
          return (
            <Pressable
              key={item.key}
              accessibilityRole="menuitem"
              accessibilityLabel={item.label}
              onPress={() => {
                onClose()
                item.onPress()
              }}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            >
              {item.icon ?
                <Icon name={item.icon} color={color} size={22} />
              : null}
              <Text color={color}>{item.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </Modal>
  )
}

type Box = { width: number; height: number }
type Insets = { top: number; bottom: number }

/** Below the anchor when it fits, above it otherwise; never past the screen's safe edges. */
export function placeMenu(
  anchor: MenuAnchor,
  itemCount: number,
  window: Box,
  insets: Insets
) {
  const height = itemCount * ITEM_HEIGHT + spacing.sm * 2
  const margin = spacing.sm
  const left = Math.min(
    Math.max(anchor.x - MENU_WIDTH, margin),
    window.width - MENU_WIDTH - margin
  )
  const below = anchor.y + OFFSET
  const fitsBelow = below + height <= window.height - insets.bottom - margin
  const top =
    fitsBelow ? below : (
      Math.max(anchor.y - OFFSET - height, insets.top + margin)
    )
  return { left, top }
}

const styles = StyleSheet.create({
  menu: {
    position: 'absolute',
    width: MENU_WIDTH,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 8,
    shadowColor: colors.text,
    shadowOpacity: 0.15,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  item: {
    height: ITEM_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  pressed: {
    backgroundColor: colors.primarySubtle,
  },
})
