import {
  fitSize,
  initialSquare,
  moveSquare,
  resizeSquare,
  toPixelCrop,
} from '../services/crop-square'

const portrait = { width: 300, height: 600 }

describe('fitSize', () => {
  it('fits a tall image to the area height', () => {
    const fitted = fitSize(
      { width: 390, height: 780 },
      { width: 400, height: 500 }
    )
    expect(fitted.width).toBeCloseTo(250)
    expect(fitted.height).toBeCloseTo(500)
  })

  it('fits a wide image to the area width', () => {
    expect(
      fitSize({ width: 800, height: 400 }, { width: 400, height: 500 })
    ).toEqual({
      width: 400,
      height: 200,
    })
  })

  it('gives nothing for an image without a size', () => {
    expect(
      fitSize({ width: 0, height: 0 }, { width: 400, height: 500 })
    ).toEqual({
      width: 0,
      height: 0,
    })
  })
})

describe('initialSquare', () => {
  it('is as wide as a tall area, at the top', () => {
    expect(initialSquare(portrait)).toEqual({ x: 0, y: 0, size: 300 })
  })

  it('is as tall as a wide area, centered across', () => {
    expect(initialSquare({ width: 600, height: 300 })).toEqual({
      x: 150,
      y: 0,
      size: 300,
    })
  })
})

describe('moveSquare', () => {
  const square = { x: 0, y: 100, size: 200 }

  it('moves by the drag', () => {
    expect(moveSquare(square, 50, 120, portrait)).toEqual({
      x: 50,
      y: 220,
      size: 200,
    })
  })

  it('stays inside the area', () => {
    expect(moveSquare(square, -40, -500, portrait)).toEqual({
      x: 0,
      y: 0,
      size: 200,
    })
    expect(moveSquare(square, 500, 900, portrait)).toEqual({
      x: 100,
      y: 400,
      size: 200,
    })
  })
})

describe('resizeSquare', () => {
  it('grows and shrinks from the bottom-right corner', () => {
    const square = { x: 20, y: 40, size: 150 }
    expect(resizeSquare(square, 30, portrait)).toEqual({
      x: 20,
      y: 40,
      size: 180,
    })
    expect(resizeSquare(square, -30, portrait)).toEqual({
      x: 20,
      y: 40,
      size: 120,
    })
  })

  it('never grows past the area', () => {
    expect(resizeSquare({ x: 100, y: 0, size: 150 }, 500, portrait).size).toBe(
      200
    )
  })

  it('never shrinks below a quarter of the shorter side', () => {
    expect(resizeSquare({ x: 0, y: 0, size: 150 }, -500, portrait).size).toBe(
      75
    )
  })
})

describe('toPixelCrop', () => {
  // A 1080×2160 screenshot shown at 300×600: 3.6 pixels per shown unit.
  const image = { width: 1080, height: 2160 }

  it('scales the square to the image pixels', () => {
    expect(toPixelCrop({ x: 50, y: 100, size: 200 }, portrait, image)).toEqual({
      originX: 180,
      originY: 360,
      width: 720,
      height: 720,
    })
  })

  it('keeps the crop inside the image after rounding', () => {
    const crop = toPixelCrop({ x: 0.2, y: 399.9, size: 200.1 }, portrait, image)
    expect(crop.originX + crop.width).toBeLessThanOrEqual(image.width)
    expect(crop.originY + crop.height).toBeLessThanOrEqual(image.height)
    expect(crop.width).toBe(crop.height)
  })
})
