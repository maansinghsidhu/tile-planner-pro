import { useEffect, useRef, useState } from 'react'
import { drawPlan, drawRoom, onPhotoReady, type RenderOptions } from '@/render'
import type { SceneRoom, SceneSurface } from '@/render'

/**
 * A canvas that draws a surface or a room.
 *
 * It owns the canvas and draws it again whenever the drawing changes, which
 * is all the app needs from it. A picture of the user's own tile arrives
 * after the first draw, so it asks to be told when one is ready.
 */
export function TileCanvas({
  surface,
  room,
  width,
  height,
  options,
}: {
  /** The one surface to draw. */
  surface?: SceneSurface | null
  /** The room to draw. It wins if it is there. */
  room?: SceneRoom | null
  width: number
  height: number
  options?: RenderOptions
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [tick, setTick] = useState(0)

  // The options are an object, so they are compared by what is in them.
  const optionKey = JSON.stringify(options ?? {})

  useEffect(() => {
    const off = onPhotoReady(() => setTick((t) => t + 1))
    return off
  }, [])

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (room) {
      drawRoom(ctx, room, canvas.width, canvas.height, options)
    } else if (surface) {
      drawPlan(ctx, surface, canvas.width, canvas.height, options)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surface, room, width, height, optionKey, tick])

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      dir="ltr"
      data-testid="tile-canvas"
      className="block h-auto w-full rounded-lg"
    />
  )
}
