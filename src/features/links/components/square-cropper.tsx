import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  StyleSheet,
  View,
  type AccessibilityActionEvent,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native'

import { ImageWithFallback } from '@/components/ui'
import { colors, radius, spacing } from '@/theme'

import {
  fitSize,
  initialSquare,
  moveSquare,
  resizeSquare,
  type Size,
  type Square,
} from '../services/crop-square'

const HANDLE_SIZE = 28
/** How far one screen-reader step moves or resizes the square, as a fraction of its side. */
const A11Y_STEP = 0.1

export type SquareCrop = {
  square: Square
  /** Size the image is shown at: the square's units. */
  shown: Size
}

export type SquareCropperProps = {
  uri: string
  /** The image's size, or any size with its aspect ratio. */
  imageSize: Size
  /** The chosen square, once the cropper is laid out and after every change. */
  onChange: (crop: SquareCrop) => void
}

type Drag = {
  mode: 'move' | 'resize'
  startX: number
  startY: number
  start: Square
}

/**
 * Shows an image as large as fits, with a square crop area over it. Drag the square to move it and
 * its corner handle to resize it; outside the square is dimmed. Screen readers adjust its size
 * (swipe up/down) and move it up or down with actions.
 */
export function SquareCropper({
  uri,
  imageSize,
  onChange,
}: SquareCropperProps) {
  const { t } = useTranslation('addLink')
  const [shown, setShown] = useState<Size | null>(null)
  const [square, setSquare] = useState<Square | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)

  function update(next: Square, size: Size) {
    setSquare(next)
    onChange({ square: next, shown: size })
  }

  function layout(event: LayoutChangeEvent) {
    const size = fitSize(imageSize, event.nativeEvent.layout)
    setShown(size)
    update(initialSquare(size), size)
  }

  function startDrag(mode: Drag['mode'], event: GestureResponderEvent) {
    if (!square) {
      return
    }
    const { pageX, pageY } = event.nativeEvent
    setDrag({ mode, startX: pageX, startY: pageY, start: square })
  }

  function moveDrag(event: GestureResponderEvent) {
    if (!drag || !shown) {
      return
    }
    const dx = event.nativeEvent.pageX - drag.startX
    const dy = event.nativeEvent.pageY - drag.startY
    update(
      drag.mode === 'move' ?
        moveSquare(drag.start, dx, dy, shown)
        // Follow the finger along the diagonal: the average of both directions.
      : resizeSquare(drag.start, (dx + dy) / 2, shown),
      shown
    )
  }

  function responder(mode: Drag['mode']) {
    return {
      onStartShouldSetResponder: () => true,
      // Keep the gesture: nothing around it should take over mid-drag.
      onResponderTerminationRequest: () => false,
      onResponderGrant: (event: GestureResponderEvent) =>
        startDrag(mode, event),
      onResponderMove: moveDrag,
      onResponderRelease: () => setDrag(null),
      onResponderTerminate: () => setDrag(null),
    }
  }

  function accessibilityAction(event: AccessibilityActionEvent) {
    if (!square || !shown) {
      return
    }
    const step = square.size * A11Y_STEP
    const actions: Record<string, () => Square> = {
      increment: () => resizeSquare(square, step, shown),
      decrement: () => resizeSquare(square, -step, shown),
      moveUp: () => moveSquare(square, 0, -step, shown),
      moveDown: () => moveSquare(square, 0, step, shown),
    }
    const action = actions[event.nativeEvent.actionName]
    if (action) {
      update(action(), shown)
    }
  }

  return (
    <View style={styles.area} onLayout={layout} testID="crop-area">
      {shown && square ?
        <View style={{ width: shown.width, height: shown.height }}>
          <ImageWithFallback
            source={uri}
            style={{ width: shown.width, height: shown.height }}
            contentFit="contain"
            testID="crop-image"
          />
          {/* Dim everything outside the square: above, below, left and right of it. */}
          <View
            style={[
              styles.dim,
              { top: 0, left: 0, right: 0, height: square.y },
            ]}
          />
          <View
            style={[
              styles.dim,
              { top: square.y + square.size, left: 0, right: 0, bottom: 0 },
            ]}
          />
          <View
            style={[
              styles.dim,
              { top: square.y, height: square.size, left: 0, width: square.x },
            ]}
          />
          <View
            style={[
              styles.dim,
              {
                top: square.y,
                height: square.size,
                left: square.x + square.size,
                right: 0,
              },
            ]}
          />
          <View
            {...responder('move')}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={t('crop.areaLabel')}
            accessibilityHint={t('crop.areaHint')}
            accessibilityActions={[
              { name: 'increment', label: t('crop.larger') },
              { name: 'decrement', label: t('crop.smaller') },
              { name: 'moveUp', label: t('crop.moveUp') },
              { name: 'moveDown', label: t('crop.moveDown') },
            ]}
            onAccessibilityAction={accessibilityAction}
            style={[
              styles.square,
              {
                left: square.x,
                top: square.y,
                width: square.size,
                height: square.size,
              },
            ]}
            testID="crop-square"
          >
            <View
              {...responder('resize')}
              hitSlop={spacing.md}
              style={styles.handle}
            />
          </View>
        </View>
      : null}
    </View>
  )
}

const styles = StyleSheet.create({
  area: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dim: {
    position: 'absolute',
    backgroundColor: colors.backdrop,
  },
  square: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  handle: {
    // Inside the square: Android doesn't deliver touches outside a parent's bounds.
    position: 'absolute',
    right: spacing.xs,
    bottom: spacing.xs,
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.surface,
    backgroundColor: colors.primary,
  },
})
