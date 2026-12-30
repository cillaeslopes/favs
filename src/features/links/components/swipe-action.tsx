import { StyleSheet } from 'react-native'
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated'

import { Icon, Text, type IconName } from '@/components/ui'
import { colors, radius, spacing } from '@/theme'

/** How far a card must be swiped for its action to run on release (dp). */
export const SWIPE_ACTION_THRESHOLD = 120

/**
 * How far a finger must move sideways before a card starts to swipe (dp). Large enough that a
 * vertical scroll, which drifts a little sideways, is taken by the list first.
 */
export const SWIPE_START_DISTANCE = 30

const ICON_SIZE = 24

/**
 * Whether a side's background is showing for the card's offset: `start` (delete) while the card
 * moves right, `end` (edit) while it moves left. Runs on the UI thread.
 */
export function isSwipeSideRevealed(
  side: 'start' | 'end',
  translation: number
): boolean {
  'worklet'
  return side === 'start' ? translation > 0 : translation < 0
}

export type SwipeActionProps = {
  /** Which side the background shows on: `start` (swiping right) or `end` (swiping left). */
  side: 'start' | 'end'
  icon: IconName
  label: string
  /** `danger` (delete) or `primary` (edit). White text and icon go on top of either. */
  tone: 'danger' | 'primary'
  /** The card's horizontal offset while swiping: the swipeable's shared value (only read). */
  translation: { readonly value: number }
}

/**
 * The background revealed behind a card while it's swiped, like Gmail's: the action's color, icon
 * and name on the side the card moves away from. The icon and name are faint until the swipe is
 * far enough to run the action on release, then grow to full strength.
 */
export function SwipeAction({
  side,
  icon,
  label,
  tone,
  translation,
}: SwipeActionProps) {
  // The swipeable stacks both sides' backgrounds in the same place (only touches are switched), so
  // the one on top would show for both directions: each shows only while the card moves its way.
  const visibility = useAnimatedStyle(() => {
    return { opacity: isSwipeSideRevealed(side, translation.value) ? 1 : 0 }
  })
  const hint = useAnimatedStyle(() => {
    const armed = Math.abs(translation.value) >= SWIPE_ACTION_THRESHOLD
    return {
      opacity: withTiming(armed ? 1 : 0.55, { duration: 120 }),
      transform: [{ scale: withTiming(armed ? 1.15 : 1, { duration: 120 }) }],
    }
  })

  return (
    <Animated.View
      style={[
        styles.background,
        { backgroundColor: tone === 'danger' ? colors.danger : colors.primary },
        side === 'start' ? styles.start : styles.end,
        visibility,
      ]}
      // Decorative: the same actions are in the card's menu, which screen readers use.
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View
        style={[styles.hint, side === 'end' && styles.hintEnd, hint]}
      >
        <Icon name={icon} color="onPrimary" size={ICON_SIZE} />
        <Text variant="label" color="onPrimary">
          {label}
        </Text>
      </Animated.View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  background: {
    // As wide as the card: a full swipe slides the card all the way off.
    width: '100%',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    borderRadius: radius.lg,
  },
  start: {
    alignItems: 'flex-start',
  },
  end: {
    alignItems: 'flex-end',
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  hintEnd: {
    flexDirection: 'row-reverse',
  },
})
