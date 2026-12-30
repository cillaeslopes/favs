export type Size = { width: number; height: number }

/** A square inside an area: top-left corner and side, in the area's units. */
export type Square = { x: number; y: number; size: number }

/** Smallest crop side, as a fraction of the shorter side of the area. */
export const MIN_CROP_FRACTION = 0.25

/** The largest size with `content`'s aspect ratio that fits inside `area`. */
export function fitSize(content: Size, area: Size): Size {
  if (content.width <= 0 || content.height <= 0) {
    return { width: 0, height: 0 }
  }
  const scale = Math.min(
    area.width / content.width,
    area.height / content.height
  )
  return { width: content.width * scale, height: content.height * scale }
}

/** The largest square in `area`, centered across and at the top (where pages put what matters). */
export function initialSquare(area: Size): Square {
  const size = Math.min(area.width, area.height)
  return { x: (area.width - size) / 2, y: 0, size }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/** `square` moved by (dx, dy), kept inside `area`. */
export function moveSquare(
  square: Square,
  dx: number,
  dy: number,
  area: Size
): Square {
  return {
    ...square,
    x: clamp(square.x + dx, 0, area.width - square.size),
    y: clamp(square.y + dy, 0, area.height - square.size),
  }
}

/**
 * `square` grown (or shrunk, with a negative `delta`) from its bottom-right corner: the top-left
 * corner stays. The side stays between the minimum and what fits in `area`.
 */
export function resizeSquare(
  square: Square,
  delta: number,
  area: Size
): Square {
  const min = Math.min(area.width, area.height) * MIN_CROP_FRACTION
  const max = Math.min(area.width - square.x, area.height - square.y)
  return {
    ...square,
    size: clamp(square.size + delta, Math.min(min, max), max),
  }
}

/**
 * The crop rectangle in an image's pixels, for a square chosen on the image shown at
 * `shown` size. Rounded to whole pixels and kept inside the image.
 */
export function toPixelCrop(
  square: Square,
  shown: Size,
  image: Size
): { originX: number; originY: number; width: number; height: number } {
  const scale = shown.width > 0 ? image.width / shown.width : 0
  const side = Math.max(
    1,
    Math.round(Math.min(square.size * scale, image.width, image.height))
  )
  const originX = clamp(Math.round(square.x * scale), 0, image.width - side)
  const originY = clamp(Math.round(square.y * scale), 0, image.height - side)
  return { originX, originY, width: side, height: side }
}
