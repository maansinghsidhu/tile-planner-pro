import { formatLength, type CutPiece, type UnitSystem } from '@/engine'
import {
  affineFromTriangles,
  applyHomography,
  cellCorners,
  doorwayCamera,
  fitRect,
  homographyFromQuads,
  parseHex,
  project,
  tileCorners,
  withAlpha,
  type Camera,
  type Point,
  type Point3,
} from './geometry'
import { CHECKER_COLOURS, DESIGN_TURNS, designTexture, type DesignOptions } from './textures'
import type { SceneRoom, SceneSurface } from './scene'

/**
 * Drawing the surfaces.
 *
 * Everything is drawn onto a canvas. The joint is not drawn: the surface is
 * filled with the grout colour first and the tiles are laid on top, so the
 * gaps between them are the joint and the joint is always the right width.
 */

/** How a drawing should look. */
export interface RenderOptions {
  /** The colour used to pick out the cut tiles and to draw the marks. */
  accent?: string
  /** The paper behind the drawing. */
  paper?: string
  /** The colour of the lines and the writing. */
  ink?: string
  /** The colour of the quieter writing. */
  muted?: string
  /** Whether to draw the dimensions, the legend and the title. */
  annotations?: boolean
  /** The scale of the drawing, in pixels per millimetre. */
  scale?: number
  /** The margin round the drawing, in pixels. */
  margin?: number
  /** The units the measurements are written in. */
  units?: UnitSystem
  /** How strongly the cut tiles are picked out. */
  cutAlpha?: number
  /** Localized surface title shown above the plan. */
  areaTitle?: string
  /** Localized pattern label shown above the plan. */
  patternLabel?: string
  /** Localized legend label for whole tiles. */
  wholeTileLabel?: string
  /** Localized legend label for cut tiles. */
  cutTileLabel?: string
}

const DEFAULTS: Required<RenderOptions> = {
  accent: '#2563eb',
  paper: '#f7f5f0',
  ink: '#0f172a',
  muted: '#475569',
  annotations: true,
  scale: 0,
  margin: 28,
  units: 'metric',
  cutAlpha: 0.32,
  areaTitle: '',
  patternLabel: '',
  wholeTileLabel: 'whole tile',
  cutTileLabel: 'cut tile',
}

// ---------------------------------------------------------------- the tile photo

const photoCache = new Map<string, HTMLImageElement>()
const photoWaiters = new Set<() => void>()

/**
 * The picture of the user's own tile.
 *
 * A photo is loaded once and kept. It is not ready the first time it is
 * asked for, so anyone drawing with it listens for it and draws again.
 */
export function photoFor(dataUrl: string): HTMLImageElement | undefined {
  const existing = photoCache.get(dataUrl)
  if (existing) {
    return existing.complete && existing.naturalWidth > 0 ? existing : undefined
  }
  const image = new Image()
  image.onload = () => {
    for (const waiter of photoWaiters) waiter()
  }
  image.src = dataUrl
  photoCache.set(dataUrl, image)
  return undefined
}

/** Be told when a photo has finished loading. */
export function onPhotoReady(fn: () => void): () => void {
  photoWaiters.add(fn)
  return () => {
    photoWaiters.delete(fn)
  }
}

function options(over: RenderOptions): Required<RenderOptions> {
  return { ...DEFAULTS, ...over }
}

/**
 * Draw a surface as a plan: the room from above.
 */
export function drawPlan(
  ctx: CanvasRenderingContext2D,
  surface: SceneSurface,
  width: number,
  height: number,
  over: RenderOptions = {},
): void {
  const o = options(over)
  ctx.save()
  ctx.fillStyle = o.paper
  ctx.fillRect(0, 0, width, height)

  const fit = fitRect(
    surface.widthMm,
    surface.heightMm,
    width,
    height,
    o.margin,
    o.annotations ? 42 : 0,
  )

  // The grout, under everything.
  ctx.fillStyle = surface.groutColor
  ctx.fillRect(
    fit.offsetX,
    fit.offsetY,
    surface.widthMm * fit.scale,
    surface.heightMm * fit.scale,
  )

  drawSurfaceTiles(ctx, surface, fit.scale, fit.offsetX, fit.offsetY, o.accent, o.cutAlpha)

  // The edge of the room.
  ctx.strokeStyle = o.ink
  ctx.lineWidth = 1.5
  ctx.strokeRect(
    fit.offsetX,
    fit.offsetY,
    surface.widthMm * fit.scale,
    surface.heightMm * fit.scale,
  )

  if (o.annotations) {
    drawPlanAnnotations(ctx, surface, fit, o)
  }

  ctx.restore()
}

/**
 * Draw a wall as an elevation: the wall unrolled.
 */
export function drawElevation(
  ctx: CanvasRenderingContext2D,
  surface: SceneSurface,
  width: number,
  height: number,
  over: RenderOptions = {},
): void {
  drawPlan(ctx, surface, width, height, over)
}

/**
 * Lay the tiles of a surface down.
 */
function drawSurfaceTiles(
  ctx: CanvasRenderingContext2D,
  surface: SceneSurface,
  scale: number,
  offsetX: number,
  offsetY: number,
  accent: string,
  cutAlpha: number,
): void {
  const designOptions: DesignOptions = {
    tileWidthMm: surface.tileWidthMm,
    tileHeightMm: surface.tileHeightMm,
    finish: surface.finish,
    groutColor: surface.groutColor,
  }

  const texture = surface.designId === 'checker' ? null : designTexture(surface.designId, designOptions)
  const pattern = texture ? ctx.createPattern(texture.canvas, 'repeat') : null
  const photo = surface.photoDataUrl ? photoFor(surface.photoDataUrl) : undefined

  const pitchX = surface.tileWidthMm + surface.groutMm
  const pitchY = surface.tileHeightMm + surface.groutMm

  // Everything is cut off at the edge of the room, which is what a tile
  // that runs into a wall does.
  ctx.save()
  ctx.beginPath()
  ctx.rect(
    offsetX,
    offsetY,
    surface.widthMm * scale,
    surface.heightMm * scale,
  )
  ctx.clip()

  for (const tile of surface.tiles) {
    const corners = tileCorners(
      tile.xMm,
      tile.yMm,
      tile.widthMm,
      tile.heightMm,
      tile.rotationDeg,
    ).map((p) => ({ x: offsetX + p.x * scale, y: offsetY + p.y * scale }))

    ctx.beginPath()
    ctx.moveTo(corners[0].x, corners[0].y)
    for (let i = 1; i < corners.length; i++) ctx.lineTo(corners[i].x, corners[i].y)
    ctx.closePath()

    if (surface.designId === 'checker') {
      const column = Math.round(tile.xMm / Math.max(1, pitchX))
      const row = Math.round(tile.yMm / Math.max(1, pitchY))
      const dark = (column + row) % 2 === 0
      ctx.fillStyle = dark ? CHECKER_COLOURS.dark : CHECKER_COLOURS.light
      ctx.fill()
    } else if (photo) {
      // The user's own picture of the tile. It is drawn at the size of the
      // tile, so a tile cut at the wall shows the right part of the picture
      // and not a squashed version of it.
      ctx.save()
      ctx.clip()
      ctx.translate(offsetX + tile.xMm * scale, offsetY + tile.yMm * scale)
      ctx.scale(
        (tile.widthMm * scale) / photo.naturalWidth,
        (tile.heightMm * scale) / photo.naturalHeight,
      )
      ctx.drawImage(photo, 0, 0)
      ctx.restore()
    } else if (pattern && texture) {
      // Every tile shows its own piece of the design, the way a real floor
      // does. A design with something at its edge keeps it at the edge.
      const turn = DESIGN_TURNS[surface.designId]
        ? tileTurn(tile.xMm, tile.yMm)
        : { x: 0, y: 0 }
      const sx = (tile.widthMm * scale) / texture.width
      const sy = (tile.heightMm * scale) / texture.height
      pattern.setTransform(
        new DOMMatrix([
          sx,
          0,
          0,
          sy,
          offsetX + tile.xMm * scale + turn.x * tile.widthMm * scale,
          offsetY + tile.yMm * scale + turn.y * tile.heightMm * scale,
        ]),
      )
      ctx.fillStyle = pattern
      ctx.fill()
    } else {
      ctx.fillStyle = surface.groutColor
      ctx.fill()
    }

    // The cut tiles are picked out.
    if (tile.cut) {
      ctx.fillStyle = withAlpha(accent, cutAlpha)
      ctx.fill()
    }
  }

  ctx.restore()
}

/**
 * How far round the design a tile is turned.
 *
 * It is the same for the same tile every time, so the floor does not change
 * when it is redrawn.
 */
function tileTurn(xMm: number, yMm: number): { x: number; y: number } {
  const h = Math.abs(Math.sin(xMm * 12.9898 + yMm * 78.233) * 43758.5453) % 1
  const g = Math.abs(Math.sin(xMm * 39.3467 + yMm * 11.135) * 24634.6345) % 1
  return { x: (h - 0.5) * 0.55, y: (g - 0.5) * 0.55 }
}

/**
 * The dimensions, the legend and the title.
 */
function drawPlanAnnotations(
  ctx: CanvasRenderingContext2D,
  surface: SceneSurface,
  fit: ReturnType<typeof fitRect>,
  o: Required<RenderOptions>,
): void {
  const w = surface.widthMm * fit.scale
  const h = surface.heightMm * fit.scale

  ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif'
  ctx.fillStyle = o.muted
  ctx.textBaseline = 'middle'

  // The width along the bottom, the height up the left.
  drawDimension(
    ctx,
    fit.offsetX,
    fit.offsetY + h + 16,
    fit.offsetX + w,
    fit.offsetY + h + 16,
    o,
    formatLength(surface.widthMm, o.units),
  )
  drawDimension(
    ctx,
    fit.offsetX - 16,
    fit.offsetY,
    fit.offsetX - 16,
    fit.offsetY + h,
    o,
    formatLength(surface.heightMm, o.units),
  )

  // The title.
  ctx.textAlign = 'left'
  ctx.font = '700 13px ui-sans-serif, system-ui, sans-serif'
  ctx.fillStyle = o.ink
  ctx.fillText(o.areaTitle || surface.areaName, fit.offsetX, fit.offsetY - 12)

  ctx.textAlign = 'right'
  ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif'
  ctx.fillStyle = o.muted
  ctx.fillText(o.patternLabel || patternName(surface.patternId), fit.offsetX + w, fit.offsetY - 12)

  // The legend.
  const legendY = fit.offsetY + h + 34
  ctx.textAlign = 'left'
  ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif'
  ctx.fillStyle = o.muted

  ctx.fillStyle = surface.groutColor
  ctx.fillRect(fit.offsetX, legendY - 5, 14, 10)
  ctx.strokeStyle = withAlpha(o.ink, 0.35)
  ctx.lineWidth = 1
  ctx.strokeRect(fit.offsetX, legendY - 5, 14, 10)
  ctx.fillStyle = o.muted
  ctx.fillText(o.wholeTileLabel, fit.offsetX + 20, legendY)

  ctx.fillStyle = withAlpha(o.accent, 0.32)
  ctx.fillRect(fit.offsetX + 104, legendY - 5, 14, 10)
  ctx.strokeStyle = withAlpha(o.ink, 0.35)
  ctx.strokeRect(fit.offsetX + 104, legendY - 5, 14, 10)
  ctx.fillStyle = o.muted
  ctx.fillText(o.cutTileLabel, fit.offsetX + 124, legendY)
}

/** A dimension line with the measurement on it. */
function drawDimension(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  o: Required<RenderOptions>,
  label: string,
): void {
  const length = Math.hypot(x2 - x1, y2 - y1)
  if (length < 24) return

  ctx.strokeStyle = withAlpha(o.ink, 0.5)
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()

  const tick = 4
  ctx.beginPath()
  if (Math.abs(y2 - y1) < 1) {
    ctx.moveTo(x1, y1 - tick)
    ctx.lineTo(x1, y1 + tick)
    ctx.moveTo(x2, y2 - tick)
    ctx.lineTo(x2, y2 + tick)
  } else {
    ctx.moveTo(x1 - tick, y1)
    ctx.lineTo(x1 + tick, y1)
    ctx.moveTo(x2 - tick, y2)
    ctx.lineTo(x2 + tick, y2)
  }
  ctx.stroke()

  ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif'
  ctx.fillStyle = o.muted
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  ctx.fillText(label, (x1 + x2) / 2, Math.abs(y2 - y1) < 1 ? y1 - 4 : (y1 + y2) / 2 - 4)
}

/** The name of a pattern, for the label. */
export function patternName(id: string): string {
  switch (id) {
    case 'stack':
      return 'Stack'
    case 'offset-50':
      return 'Half offset'
    case 'offset-33':
      return 'Third offset'
    case 'offset-25':
      return 'Quarter offset'
    case 'herringbone':
      return 'Herringbone'
    case 'basketweave':
      return 'Basketweave'
    case 'pinwheel':
      return 'Pinwheel'
    case 'diagonal':
      return 'Diagonal'
    default:
      return id
  }
}

// ---------------------------------------------------------------- the room

/**
 * Draw the room: the floor and the walls, seen from the doorway.
 */
export function drawRoom(
  ctx: CanvasRenderingContext2D,
  room: SceneRoom,
  width: number,
  height: number,
  over: RenderOptions = {},
): void {
  // The cut tiles are picked out, but not so hard that the room looks like
  // a drawing of a job rather than a room.
  const o = options({ cutAlpha: 0.16, ...over })

  ctx.save()
  ctx.fillStyle = o.paper
  ctx.fillRect(0, 0, width, height)

  const camera = roomCamera(room, width, height)
  const L = room.lengthMm
  const W = room.widthMm
  const H = Math.max(1, room.heightMm)

  // The walls first, so the floor covers the joint where they meet.
  for (const wall of room.walls) {
    const side = wall.placement.kind === 'wall' ? wall.placement.side : null
    if (!side || side === 'south') continue
    const corners = wallQuad(side, L, W, H)
    const quad = corners.map((c) => project(camera, c))
    const source = renderSurfaceToCanvas(wall, wall.widthMm, wall.heightMm, o)
    warpSurface(ctx, source, quad, 8)
  }

  if (room.floor) {
    const quad = [
      project(camera, { x: 0, y: 0, z: 0 }),
      project(camera, { x: L, y: 0, z: 0 }),
      project(camera, { x: L, y: W, z: 0 }),
      project(camera, { x: 0, y: W, z: 0 }),
    ]
    const source = renderSurfaceToCanvas(room.floor, L, W, o)
    warpSurface(ctx, source, quad, 10)
  }

  // A soft shade round the edge, so the room has some depth to it.
  const vignette = ctx.createRadialGradient(
    width / 2,
    height * 0.45,
    Math.min(width, height) * 0.25,
    width / 2,
    height * 0.5,
    Math.max(width, height) * 0.75,
  )
  vignette.addColorStop(0, 'rgba(0,0,0,0)')
  vignette.addColorStop(1, 'rgba(0,0,0,0.34)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, width, height)

  ctx.restore()
}

/** The camera that looks into the room. */
export function roomCamera(room: SceneRoom, width: number, height: number): Camera {
  return doorwayCamera(room.lengthMm, room.widthMm, room.heightMm, width, height)
}

/**
 * The corners of a wall, in the room.
 *
 * The order matches the source picture: the first two points are along the
 * floor and the last two are along the ceiling, so the design is the right
 * way up and the corners of the room meet.
 */
export function wallQuad(side: string, L: number, W: number, H: number): Point3[] {
  switch (side) {
    case 'north':
      return [
        { x: 0, y: W, z: 0 },
        { x: L, y: W, z: 0 },
        { x: L, y: W, z: H },
        { x: 0, y: W, z: H },
      ]
    case 'east':
      return [
        { x: L, y: W, z: 0 },
        { x: L, y: 0, z: 0 },
        { x: L, y: 0, z: H },
        { x: L, y: W, z: H },
      ]
    case 'west':
      return [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: W, z: 0 },
        { x: 0, y: W, z: H },
        { x: 0, y: 0, z: H },
      ]
    default:
      return [
        { x: 0, y: 0, z: 0 },
        { x: L, y: 0, z: 0 },
        { x: L, y: 0, z: H },
        { x: 0, y: 0, z: H },
      ]
  }
}

/**
 * Render a surface flat, at a resolution that keeps the detail.
 */
export function renderSurfaceToCanvas(
  surface: SceneSurface,
  widthMm: number,
  heightMm: number,
  over: RenderOptions = {},
): HTMLCanvasElement {
  const o = options(over)
  const pixelsPerMm = Math.min(4, Math.max(0.5, 1400 / Math.max(1, widthMm)))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(widthMm * pixelsPerMm))
  canvas.height = Math.max(1, Math.round(heightMm * pixelsPerMm))
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  const fit = {
    scale: pixelsPerMm,
    offsetX: 0,
    offsetY: 0,
    width: canvas.width,
    height: canvas.height,
  }

  ctx.fillStyle = surface.groutColor
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  drawSurfaceTiles(ctx, surface, fit.scale, 0, 0, o.accent, o.cutAlpha)
  return canvas
}

/**
 * Draw a picture onto a quadrilateral.
 *
 * A canvas cannot turn a picture onto a shape that is not a square, so the
 * shape is cut into a grid and each piece is drawn with its own turn. With
 * eight pieces across it cannot be told from the real thing.
 */
export function warpSurface(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  destination: Point[],
  cells = 8,
): void {
  if (destination.length !== 4) return

  const srcRect = {
    xMm: 0,
    yMm: 0,
    widthMm: source.width,
    heightMm: source.height,
  }
  const map = homographyFromQuads(
    [
      { x: 0, y: 0 },
      { x: source.width, y: 0 },
      { x: source.width, y: source.height },
      { x: 0, y: source.height },
    ],
    destination,
  )

  for (let row = 0; row < cells; row++) {
    for (let column = 0; column < cells; column++) {
      const sourceCell = cellCorners(srcRect, column, row, cells, cells)
      const destinationCell = sourceCell.map((p) => applyHomography(map, p))
      const affine = affineFromTriangles(
        [sourceCell[0], sourceCell[1], sourceCell[3]],
        [destinationCell[0], destinationCell[1], destinationCell[3]],
      )

      ctx.save()
      ctx.setTransform(affine.a, affine.b, affine.c, affine.d, affine.e, affine.f)
      ctx.beginPath()
      const w = srcRect.widthMm / cells
      const h = srcRect.heightMm / cells
      ctx.rect(sourceCell[0].x, sourceCell[0].y, w, h)
      ctx.clip()
      ctx.drawImage(source, 0, 0)
      ctx.restore()
    }
  }
}

// ---------------------------------------------------------------- export

/**
 * Draw a surface to a picture, for saving.
 */
export function surfaceToCanvas(
  surface: SceneSurface,
  width: number,
  height: number,
  over: RenderOptions = {},
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) drawPlan(ctx, surface, width, height, over)
  return canvas
}

/**
 * Draw a room to a picture, for saving.
 */
export function roomToCanvas(
  room: SceneRoom,
  width: number,
  height: number,
  over: RenderOptions = {},
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) drawRoom(ctx, room, width, height, over)
  return canvas
}

/**
 * Turn a picture into a blob, for saving.
 */
export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png')
  })
}

/** The colour of a cut tile, for the legend. */
export function cutColour(accent: string): string {
  return withAlpha(accent, 0.32)
}

/** The accent colour as red, green and blue. */
export function accentRgb(accent: string): [number, number, number] {
  return parseHex(accent) ?? [227, 155, 61]
}

/** The cut list of a surface, for the sheet. */
export function cutsOf(surface: SceneSurface): { size: string; count: number }[] {
  return surface.cuts.map((c) => ({
    size: `${Math.round(c.widthMm)} x ${Math.round(c.heightMm)} mm`,
    count: c.count,
  }))
}

/** The edge a tile was cut against, for the sheet. */
export function edgeName(edge: CutPiece['edge']): string {
  switch (edge) {
    case 'start':
      return 'the start edge'
    case 'end':
      return 'the end edge'
    case 'corner':
      return 'a corner'
    default:
      return 'across the room'
  }
}
