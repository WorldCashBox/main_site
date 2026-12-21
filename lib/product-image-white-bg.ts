export type PixelBuffer = {
  data: Uint8ClampedArray
  width: number
  height: number
}

const BORDER_BLACK_MAX = 14
const BORDER_BLACK_RATIO = 0.82
const FILL_MAX = 8
const FRINGE_MAX = 32
const FRINGE_PX = 2
const MIN_ALPHA = 16

function pixelOffset(x: number, y: number, width: number): number {
  return (y * width + x) * 4
}

function maxChannel(data: Uint8ClampedArray, offset: number): number {
  return Math.max(data[offset], data[offset + 1], data[offset + 2])
}

function isNearBlack(data: Uint8ClampedArray, offset: number, maxValue: number): boolean {
  return data[offset + 3] >= MIN_ALPHA && maxChannel(data, offset) <= maxValue
}

export function isBlackStudioBackground(image: PixelBuffer): boolean {
  const { data, width, height } = image
  if (width < 2 || height < 2) return false

  let total = 0
  let black = 0

  const consider = (x: number, y: number) => {
    total += 1
    if (isNearBlack(data, pixelOffset(x, y, width), BORDER_BLACK_MAX)) {
      black += 1
    }
  }

  for (let x = 0; x < width; x += 1) {
    consider(x, 0)
    consider(x, height - 1)
  }
  for (let y = 1; y < height - 1; y += 1) {
    consider(0, y)
    consider(width - 1, y)
  }

  return total > 0 && black / total >= BORDER_BLACK_RATIO
}

function paintWhite(data: Uint8ClampedArray, offset: number) {
  data[offset] = 255
  data[offset + 1] = 255
  data[offset + 2] = 255
  data[offset + 3] = 255
}

/**
 * Turns a black studio backdrop into white.
 * Only edge-connected near-black pixels are replaced, so dark product bodies stay intact.
 */
export function whitenBlackStudioBackground(image: PixelBuffer): boolean {
  if (!isBlackStudioBackground(image)) return false

  const { data, width, height } = image
  const total = width * height
  const filled = new Uint8Array(total)
  const stack = new Int32Array(total)
  let stackSize = 0

  const tryFill = (x: number, y: number, maxValue: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return
    const index = y * width + x
    if (filled[index]) return
    if (!isNearBlack(data, index * 4, maxValue)) return
    filled[index] = 1
    stack[stackSize] = index
    stackSize += 1
  }

  for (let x = 0; x < width; x += 1) {
    tryFill(x, 0, FILL_MAX)
    tryFill(x, height - 1, FILL_MAX)
  }
  for (let y = 0; y < height; y += 1) {
    tryFill(0, y, FILL_MAX)
    tryFill(width - 1, y, FILL_MAX)
  }

  while (stackSize > 0) {
    stackSize -= 1
    const index = stack[stackSize]
    const x = index % width
    const y = (index - x) / width
    tryFill(x + 1, y, FILL_MAX)
    tryFill(x - 1, y, FILL_MAX)
    tryFill(x, y + 1, FILL_MAX)
    tryFill(x, y - 1, FILL_MAX)
  }

  for (let pass = 0; pass < FRINGE_PX; pass += 1) {
    const grown: number[] = []
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const index = y * width + x
        if (filled[index]) continue
        const touchesFilled =
          (x > 0 && filled[index - 1]) ||
          (x + 1 < width && filled[index + 1]) ||
          (y > 0 && filled[index - width]) ||
          (y + 1 < height && filled[index + width])
        if (!touchesFilled) continue
        if (!isNearBlack(data, index * 4, FRINGE_MAX)) continue
        grown.push(index)
      }
    }
    for (let i = 0; i < grown.length; i += 1) {
      filled[grown[i]] = 1
    }
  }

  for (let index = 0; index < total; index += 1) {
    if (filled[index]) paintWhite(data, index * 4)
  }

  return true
}
