import { useEffect, useRef } from 'react'
import { designTexture } from '@/render'
import type { TileFinish } from '@/engine'

/**
 * A small picture of a tile design.
 *
 * The design is drawn at the size of the tile it is for, so the swatch shows
 * what the floor will look like: the grain runs the right way and the joints
 * are the right width.
 */
export function DesignSwatch({
  designId,
  size = 48,
  tileWidthMm = 300,
  tileHeightMm = 300,
  finish = 'matte',
  groutColor = '#cfc8ba',
  className = '',
}: {
  designId: string
  size?: number
  tileWidthMm?: number
  tileHeightMm?: number
  finish?: TileFinish
  groutColor?: string
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const texture = designTexture(designId, {
      tileWidthMm,
      tileHeightMm,
      finish,
      groutColor,
    })
    if (!texture) {
      ctx.fillStyle = groutColor
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      return
    }
    ctx.drawImage(texture.canvas, 0, 0, canvas.width, canvas.height)
  }, [designId, size, tileWidthMm, tileHeightMm, finish, groutColor])

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      dir="ltr"
      aria-hidden="true"
      className={`rounded border border-ink-700 object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
