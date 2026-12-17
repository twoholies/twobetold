/** Downscale an uploaded image and re-encode it (WebP when the browser can, else JPEG/PNG). */
export async function compressImage(
  file: Blob,
  { maxSize = 1080, keepAlpha = false, quality = 0.88 } = {},
): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await decode(file)
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, width, height)
  if ('close' in bitmap) bitmap.close()
  const toBlob = (type: string) =>
    new Promise<Blob | null>((res) => canvas.toBlob(res, type, quality))
  let blob = await toBlob('image/webp')
  if (!blob || blob.type !== 'image/webp') blob = await toBlob(keepAlpha ? 'image/png' : 'image/jpeg')
  canvas.width = canvas.height = 0
  if (!blob) throw new Error('Could not process this image.')
  return { blob, width, height }
}

/** createImageBitmap, or an <img> where Safari cannot (some iPhone photos). */
async function decode(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file)
  } catch {
    const url = URL.createObjectURL(file)
    try {
      const img = new Image()
      img.src = url
      await img.decode().catch(() => { throw new Error('This file is not an image the browser can open (try a JPEG or PNG).') })
      return img
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  }
}
