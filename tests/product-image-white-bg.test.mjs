import assert from 'node:assert/strict'
import test from 'node:test'
import {
  isBlackStudioBackground,
  whitenBlackStudioBackground,
} from '../lib/product-image-white-bg.ts'

function solid(width, height, rgba) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = rgba[0]
    data[i * 4 + 1] = rgba[1]
    data[i * 4 + 2] = rgba[2]
    data[i * 4 + 3] = rgba[3]
  }
  return { data, width, height }
}

function setPixel(image, x, y, rgba) {
  const offset = (y * image.width + x) * 4
  image.data[offset] = rgba[0]
  image.data[offset + 1] = rgba[1]
  image.data[offset + 2] = rgba[2]
  image.data[offset + 3] = rgba[3]
}

function getPixel(image, x, y) {
  const offset = (y * image.width + x) * 4
  return [
    image.data[offset],
    image.data[offset + 1],
    image.data[offset + 2],
    image.data[offset + 3],
  ]
}

test('whitens edge-connected black studio background and keeps the product', () => {
  const image = solid(7, 7, [0, 0, 0, 255])
  for (let y = 2; y <= 4; y += 1) {
    for (let x = 2; x <= 4; x += 1) {
      setPixel(image, x, y, [40, 40, 40, 255])
    }
  }
  setPixel(image, 3, 3, [0, 0, 0, 255])

  assert.equal(isBlackStudioBackground(image), true)
  assert.equal(whitenBlackStudioBackground(image), true)
  assert.deepEqual(getPixel(image, 0, 0), [255, 255, 255, 255])
  assert.deepEqual(getPixel(image, 2, 2), [40, 40, 40, 255])
  assert.deepEqual(getPixel(image, 3, 3), [0, 0, 0, 255])
})

test('leaves white and transparent product photos unchanged', () => {
  const white = solid(5, 5, [250, 250, 250, 255])
  setPixel(white, 2, 2, [20, 20, 20, 255])
  assert.equal(whitenBlackStudioBackground(white), false)
  assert.deepEqual(getPixel(white, 0, 0), [250, 250, 250, 255])

  const transparent = solid(5, 5, [0, 0, 0, 0])
  setPixel(transparent, 2, 2, [30, 30, 30, 255])
  assert.equal(isBlackStudioBackground(transparent), false)
  assert.equal(whitenBlackStudioBackground(transparent), false)
  assert.deepEqual(getPixel(transparent, 0, 0), [0, 0, 0, 0])
})
