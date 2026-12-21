'use client'

import { useEffect, useState, type CSSProperties, type ImgHTMLAttributes } from 'react'
import { whitenBlackStudioBackground } from '@/lib/product-image-white-bg'

const resolvedCache = new Map<string, string>()
const pendingCache = new Map<string, Promise<string>>()

function loadHtmlImage(src: string, useCors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    if (useCors) image.crossOrigin = 'anonymous'
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('image_load_failed'))
    image.src = src
  })
}

async function whitenImageSrc(src: string): Promise<string> {
  const cached = resolvedCache.get(src)
  if (cached) return cached

  const pending = pendingCache.get(src)
  if (pending) return pending

  const task = (async () => {
    let image: HTMLImageElement
    try {
      image = await loadHtmlImage(src, true)
    } catch {
      image = await loadHtmlImage(src, false)
      resolvedCache.set(src, src)
      return src
    }

    try {
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context || canvas.width < 2 || canvas.height < 2) {
        resolvedCache.set(src, src)
        return src
      }

      context.drawImage(image, 0, 0)
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
      const changed = whitenBlackStudioBackground(pixels)
      if (!changed) {
        resolvedCache.set(src, src)
        return src
      }

      context.putImageData(pixels, 0, 0)
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/png')
      })
      if (!blob) {
        resolvedCache.set(src, src)
        return src
      }

      const objectUrl = URL.createObjectURL(blob)
      resolvedCache.set(src, objectUrl)
      return objectUrl
    } catch {
      resolvedCache.set(src, src)
      return src
    }
  })()

  pendingCache.set(src, task)
  try {
    return await task
  } finally {
    pendingCache.delete(src)
  }
}

type ProductImageProps = {
  src: string
  alt: string
  className?: string
  style?: CSSProperties
  loading?: ImgHTMLAttributes<HTMLImageElement>['loading']
  decoding?: ImgHTMLAttributes<HTMLImageElement>['decoding']
  onLoad?: ImgHTMLAttributes<HTMLImageElement>['onLoad']
  onError?: ImgHTMLAttributes<HTMLImageElement>['onError']
}

export default function ProductImage({
  src,
  alt,
  className,
  style,
  loading = 'lazy',
  decoding = 'async',
  onLoad,
  onError,
}: ProductImageProps) {
  const cached = resolvedCache.get(src)
  const [displaySrc, setDisplaySrc] = useState(cached || src)
  const [ready, setReady] = useState(Boolean(cached))

  useEffect(() => {
    let cancelled = false
    const cachedSrc = resolvedCache.get(src)
    if (cachedSrc) {
      setDisplaySrc(cachedSrc)
      setReady(true)
      return
    }

    setDisplaySrc(src)
    setReady(false)

    whitenImageSrc(src)
      .then((nextSrc) => {
        if (cancelled) return
        setDisplaySrc(nextSrc)
        setReady(true)
      })
      .catch(() => {
        if (cancelled) return
        setDisplaySrc(src)
        setReady(true)
      })

    return () => {
      cancelled = true
    }
  }, [src])

  return (
    <img
      src={displaySrc}
      alt={alt}
      className={className}
      loading={loading}
      decoding={decoding}
      onLoad={onLoad}
      onError={onError}
      style={{
        ...style,
        opacity: ready ? style?.opacity ?? 1 : 0,
        backgroundColor: 'transparent',
      }}
    />
  )
}
