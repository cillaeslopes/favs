import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import type { ComponentRef, RefObject } from 'react'
import type { View } from 'react-native'
import { captureRef } from 'react-native-view-shot'

import { toPixelCrop, type Size, type Square } from './crop-square'

export type CaptureTarget = RefObject<ComponentRef<typeof View> | null>

/** Time to let a loaded page finish drawing (fonts, images, scripts) before the screenshot. */
export const SCREENSHOT_SETTLE_MS = 1500

/**
 * Captures what a view shows (here, a web page in a WebView) as a PNG and resolves with its URI.
 * The view must be a plain `View` with `collapsable={false}`, or Android has nothing to capture.
 * PNG keeps it lossless until the crop is saved.
 */
export function captureView(view: CaptureTarget): Promise<string> {
  return captureRef(view, { format: 'png', result: 'tmpfile' })
}

/**
 * Crops `square`, chosen on the image shown at `shown` size, out of the image at `uri`. Resolves
 * with the cropped JPEG's URI, in the cache: store it with `storeLocalImage` before saving the link.
 */
export async function cropSquare(
  uri: string,
  square: Square,
  shown: Size
): Promise<string> {
  const image = await ImageManipulator.manipulate(uri).renderAsync()
  const cropped = await ImageManipulator.manipulate(image)
    .crop(toPixelCrop(square, shown, image))
    .renderAsync()
  const result = await cropped.saveAsync({
    format: SaveFormat.JPEG,
    compress: 0.85,
  })
  return result.uri
}
