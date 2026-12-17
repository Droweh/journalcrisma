export const MAX_INPUT_BYTES = 20 * 1024 * 1024
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
export const MAX_IMAGE_DIMENSION = 1600
export const MAX_ATTACHMENTS_PER_ENTRY = 10
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const JPEG_QUALITY = 0.82

export type CompressedImage = {
  blob: Blob
  mimeType: 'image/jpeg'
  width: number
  height: number
}

export type CompressResult =
  | { ok: true; data: CompressedImage }
  | { ok: false; message: string }

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('image-decode'))
    image.src = url
  })
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
  })
}

export async function compressImageFile(file: File): Promise<CompressResult> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { ok: false, message: 'Solo se pueden adjuntar fotos JPG, PNG o WebP.' }
  }
  if (file.size > MAX_INPUT_BYTES) {
    return { ok: false, message: 'Cada foto puede pesar como máximo 20 MB.' }
  }

  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url)
    if (!image.naturalWidth || !image.naturalHeight) {
      return { ok: false, message: 'No pudimos leer esta imagen. Prueba con otra foto.' }
    }

    const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight))
    const width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = Math.max(1, Math.round(image.naturalHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) {
      return { ok: false, message: 'No pudimos comprimir esta imagen. Prueba con otra foto.' }
    }
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, 0, 0, width, height)

    const blob = await canvasToBlob(canvas)
    if (!blob || blob.size === 0) {
      return { ok: false, message: 'No pudimos comprimir esta imagen. Prueba con otra foto.' }
    }
    if (blob.size > MAX_UPLOAD_BYTES) {
      return {
        ok: false,
        message: 'La foto sigue siendo demasiado grande después de comprimirla. Prueba con otra.',
      }
    }

    return {
      ok: true,
      data: { blob, mimeType: 'image/jpeg', width, height },
    }
  } catch {
    return { ok: false, message: 'No pudimos leer esta imagen. Prueba con otra foto.' }
  } finally {
    URL.revokeObjectURL(url)
  }
}
