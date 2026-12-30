import { Image } from 'expo-image'
import { useState } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'

import { DEFAULT_PLACEHOLDER_COLOR, type PlaceholderColor } from '@/theme'

import { EmptyImage } from './empty-image'

/** Box styles valid for both the image and its placeholder view (images can't scroll). */
export type ImageBoxStyle = Omit<ViewStyle, 'overflow'> & {
  overflow?: 'visible' | 'hidden'
}

export type ImageWithFallbackProps = {
  /** Remote URL, local file URI or a `require()`d asset. Missing source shows the placeholder. */
  source: string | number | undefined
  /** Must include the dimensions: the placeholder takes exactly the same box. */
  style: StyleProp<ImageBoxStyle>
  contentFit?: 'cover' | 'contain'
  /** Star color of the placeholder. Default: `red`. */
  placeholderColor?: PlaceholderColor
  /** Describes the image for screen readers. Omit for decorative images. */
  accessibilityLabel?: string
  testID?: string
}

/**
 * Image that never leaves an empty or broken box: when the source is missing or fails to load,
 * it shows the star placeholder (`EmptyImage`), with the same size and shape.
 */
export function ImageWithFallback({
  source,
  style,
  contentFit = 'cover',
  placeholderColor = DEFAULT_PLACEHOLDER_COLOR,
  accessibilityLabel,
  testID,
}: ImageWithFallbackProps) {
  // Remember which source failed, so a new source gets a fresh attempt.
  const [failedSource, setFailedSource] = useState<string | number | null>(null)
  const showFallback = source === undefined || source === failedSource
  const a11y =
    accessibilityLabel ?
      {
        accessible: true,
        accessibilityRole: 'image' as const,
        accessibilityLabel,
      }
    : { accessible: false }

  if (showFallback) {
    return (
      <EmptyImage
        color={placeholderColor}
        style={style}
        testID={testID && `${testID}-fallback`}
        {...a11y}
      />
    )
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
  )
}
