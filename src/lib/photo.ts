/**
 * Getting a photo ready to use.
 *
 * A phone camera produces a photo far bigger than a tile picture needs:
 * twelve megapixels is four megabytes of base64, which is slow to store and
 * slow to draw. So the photo is scaled down first, which also makes the
 * feature work on a modern phone at all.
 */

/** The longest edge of the photo we keep. */
const MAX_EDGE = 1400

/** The quality of the JPEG we keep. */
const QUALITY = 0.82

export interface PreparedPhoto {
  /** The photo as a JPEG data URL. */
  dataUrl: string
  width: number
  height: number
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('That photo could not be read.'))
    }
    image.src = url
  })
}

/**
 * Scale the photo down and turn it into a JPEG.
 */
export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  const image = await loadImage(file)
  const scale = Math.min(1, MAX_EDGE / Math.max(image.width, image.height))
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This device cannot read the photo.')
  context.drawImage(image, 0, 0, width, height)

  return { dataUrl: canvas.toDataURL('image/jpeg', QUALITY), width, height }
}
