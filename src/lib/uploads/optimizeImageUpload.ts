const MAX_IMAGE_DIMENSION = 2400
const IMAGE_QUALITY = 0.82

export function isPhotoLikeUpload(file: Pick<File, 'type' | 'name'>) {
  const lowerName = file.name.toLowerCase()

  return file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|heic|heif)$/i.test(lowerName)
}

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Image could not be prepared for upload staging.'))
    image.src = url
  })
}

export async function optimizeImageUpload(file: File) {
  if (!isPhotoLikeUpload(file) || typeof window === 'undefined') {
    return {
      optimized: false,
      preparedBytes: file.size,
      note: 'Document kept in original form.',
    }
  }

  const objectUrl = window.URL.createObjectURL(file)

  try {
    const image = await loadImage(objectUrl)
    const longestSide = Math.max(image.width, image.height)
    const scale = longestSide > MAX_IMAGE_DIMENSION ? MAX_IMAGE_DIMENSION / longestSide : 1

    const canvas = window.document.createElement('canvas')
    canvas.width = Math.max(Math.round(image.width * scale), 1)
    canvas.height = Math.max(Math.round(image.height * scale), 1)

    const context = canvas.getContext('2d')

    if (!context) {
      return {
        optimized: false,
        preparedBytes: file.size,
        note: 'Photo kept in original form because optimization was not available.',
      }
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', IMAGE_QUALITY),
    )

    if (!blob) {
      return {
        optimized: false,
        preparedBytes: file.size,
        note: 'Photo kept in original form because compression could not be completed.',
      }
    }

    return {
      optimized: true,
      preparedBytes: blob.size,
      note:
        blob.size < file.size
          ? 'Photo optimized for mobile upload reliability before staging.'
          : 'Photo staging kept the original size because compression did not reduce it.',
    }
  } catch {
    return {
      optimized: false,
      preparedBytes: file.size,
      note: 'Photo kept in original form because optimization failed.',
    }
  } finally {
    window.URL.revokeObjectURL(objectUrl)
  }
}
