import { Capacitor, registerPlugin } from '@capacitor/core'

/**
 * Saving things.
 *
 * On web, triggers a standard browser download. On native Android (Capacitor),
 * writes the real file directly into Downloads via `AppExportPlugin` so
 * pictures, PDF layout sheets, CSV shopping lists, and JSON backups work
 * reliably offline without `blob:` WebView download failures.
 */

interface AppExportPluginInterface {
  saveFile(opts: {
    filename: string
    mimeType: string
    base64Data: string
  }): Promise<{ saved: boolean; filename: string; uri: string }>
}

const AppExport = registerPlugin<AppExportPluginInterface>('AppExport')

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const res = typeof reader.result === 'string' ? reader.result : ''
      const comma = res.indexOf(',')
      resolve(comma >= 0 ? res.slice(comma + 1) : res)
    }
    reader.onerror = () => reject(reader.error ?? new Error('Could not read export blob'))
    reader.readAsDataURL(blob)
  })
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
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

/** Save a blob as a file. */
export async function downloadBlob(blob: Blob, filename: string): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    try {
      const base64Data = await blobToBase64(blob)
      const res = await AppExport.saveFile({
        filename,
        mimeType: blob.type || 'application/octet-stream',
        base64Data,
      })
      return res?.filename || filename
    } catch {
      triggerBrowserDownload(blob, filename)
      return filename
    }
  }
  triggerBrowserDownload(blob, filename)
  return filename
}

/** Save a canvas as a picture. */
export async function downloadCanvas(canvas: HTMLCanvasElement, filename: string): Promise<string> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (blob) {
    return downloadBlob(blob, filename)
  }
  return filename
}

/** Save some text as a file. */
export async function downloadText(
  text: string,
  filename: string,
  type = 'text/plain',
): Promise<string> {
  return downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), filename)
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
  await downloadBlob(blob, filename)
  return 'downloaded'
}
