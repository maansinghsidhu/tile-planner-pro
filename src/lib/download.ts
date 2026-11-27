/**
 * Saving things.
 *
 * The browser does the saving, so it is one helper for a picture, one for a
 * document and one for a list.
 */

/** Save a blob as a file. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  // The browser needs a moment to start the download before the link goes.
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** Save a canvas as a picture. */
export function downloadCanvas(canvas: HTMLCanvasElement, filename: string): void {
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, filename)
  }, 'image/png')
}

/** Save some text as a file. */
export function downloadText(text: string, filename: string, type = 'text/plain'): void {
  downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), filename)
}

/**
 * A file name from a project name.
 *
 * Nothing but letters, numbers and dashes, so it works on every machine.
 */
export function fileNameFor(name: string, extension: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${slug || 'tile-plan'}.${extension}`
}

/**
 * Share a file, if the browser can, or save it if it cannot.
 */
export async function shareOrDownload(
  blob: Blob,
  filename: string,
  title: string,
): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], filename, { type: blob.type })
  if (navigator.canShare?.({ files: [file] }) && navigator.share) {
    try {
      await navigator.share({ files: [file], title })
      return 'shared'
    } catch {
      // The person cancelled, or the share failed. Either way, save it.
    }
  }
  downloadBlob(blob, filename)
  return 'downloaded'
}
