import type { TileFinish } from '@/engine'
import {
  mixColour,
  periodicFbm,
  periodicRidged,
  periodicWarped,
  randomFrom,
  rgb,
} from './noise'

/**
 * The tile designs.
 *
 * Every design is drawn onto a canvas at the size of the tile it is for, so
 * a design can be used straight off as the fill for the tile. There are no
 * image files, so there is nothing to license and nothing to download, and
 * the whole thing works with no signal.
 *
 * The noise is periodic, so the design meets itself at its edges and the
 * floor does not look like a grid of stickers.
 */

/** Every design the app knows how to draw. */
export const DESIGN_IDS = [
  'plain',
  'stone',
  'marble',
  'slate',
  'wood',
  'subway',
  'brick',
  'mosaic',
  'penny',
  'hex',
  'terrazzo',
  'concrete',
  'checker',
] as const

export type DesignId = (typeof DESIGN_IDS)[number]

/** What a design needs to know about the tile it is for. */
export interface DesignOptions {
  /** The tile's own size, in millimetres. */
  tileWidthMm: number
  tileHeightMm: number
  /** How the face of the tile behaves. */
  finish: TileFinish
  /** The colour of the joint, so the design can sit with it. */
  groutColor: string
}

/** A drawn design, ready to be used as a fill. */
export interface DesignTexture {
  canvas: HTMLCanvasElement
  width: number
  height: number
}

type Painter = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: DesignOptions,
) => void

/** How big a design is drawn, across the long side of the tile. */
const TEXTURE_SIZE = 512

const cache = new Map<string, DesignTexture | null>()

function canvasOf(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  return canvas
}

/**
 * The design for a tile, drawn and cached.
 *
 * The cache is keyed by the design and the size of the tile, because the same
 * tile in the same room always wants the same picture and drawing it again
 * for every tile would be slow.
 */
export function designTexture(designId: string, options: DesignOptions): DesignTexture | null {
  const key = `${designId}|${options.tileWidthMm}x${options.tileHeightMm}|${options.finish}|${options.groutColor}`
  if (cache.has(key)) return cache.get(key) ?? null

  const painter = PAINTERS[designId]
  if (!painter) {
    cache.set(key, null)
    return null
  }

  // The picture is as wide as the tile is long, so the design is never
  // turned a quarter out for a rectangular tile.
  const aspect = options.tileHeightMm / Math.max(1, options.tileWidthMm)
  const width = aspect >= 1 ? TEXTURE_SIZE / aspect : TEXTURE_SIZE
  const height = aspect >= 1 ? TEXTURE_SIZE : TEXTURE_SIZE * aspect

  const canvas = canvasOf(width, height)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    cache.set(key, null)
    return null
  }

  painter(ctx, canvas.width, canvas.height, options)

  const texture: DesignTexture = { canvas, width: canvas.width, height: canvas.height }
  cache.set(key, texture)
  return texture
}

/** Throw the cached designs away. Used when the tile changes. */
export function clearDesignCache(): void {
  cache.clear()
}

/**
 * Draw a picture from a noise function, one pixel at a time.
 *
 * The colour comes from a function of the position, which is the only way to
 * get a veined marble rather than a grey blur.
 */
function paintNoise(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  shade: (x: number, y: number) => [number, number, number],
): void {
  const image = ctx.createImageData(width, height)
  const data = image.data
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = shade(x / width, y / height)
      const i = (y * width + x) * 4
      data[i] = r
      data[i + 1] = g
      data[i + 2] = b
      data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
}

// ---------------------------------------------------------------- the designs

const PAINTERS: Record<string, Painter> = {
  /** A flat colour with a whisper of drift, so it is not dead flat. */
  plain(ctx, width, height) {
    paintNoise(ctx, width, height, (x, y) => {
      const n = periodicFbm(x * 4, y * 4, 11, 4, 4, 3)
      return mixColour([214, 210, 202], [232, 229, 222], n)
    })
  },

  /** Warm limestone: soft mottling with a fine grain over it. */
  stone(ctx, width, height) {
    paintNoise(ctx, width, height, (x, y) => {
      const broad = periodicFbm(x * 3, y * 3, 31, 3, 3, 4)
      const grain = periodicFbm(x * 64, y * 64, 53, 64, 64, 2)
      const base = mixColour([203, 197, 184], [232, 228, 219], broad)
      // The grain is a small shift either way, so it reads as a texture and
      // not as a mark.
      const shift = (grain - 0.5) * 24
      return [
        Math.max(0, Math.min(255, base[0] + shift)),
        Math.max(0, Math.min(255, base[1] + shift)),
        Math.max(0, Math.min(255, base[2] + shift)),
      ]
    })
  },

  /** Marble: sharp wandering veins over a pale ground. */
  marble(ctx, width, height) {
    paintNoise(ctx, width, height, (x, y) => {
      const wander = periodicWarped(x * 3, y * 3, 71, 3, 3, 1.4, 4)
      const vein = periodicRidged(x * 3 + wander * 1.8, y * 3, 89, 3, 3, 5)
      const sharp = Math.pow(Math.max(0, vein - 0.55) / 0.45, 1.6)
      const haze = periodicFbm(x * 5, y * 5, 101, 5, 5, 3)
      let colour = mixColour([244, 243, 240], [226, 226, 224], haze * 0.5)
      colour = mixColour(colour, [92, 94, 100], sharp * 0.85)
      return colour
    })
  },

  /** Slate: dark, riven, with the grain running across it. */
  slate(ctx, width, height) {
    paintNoise(ctx, width, height, (x, y) => {
      const riven = periodicFbm(x * 2, y * 26, 131, 2, 26, 4)
      const broad = periodicFbm(x * 3, y * 3, 149, 3, 3, 3)
      let colour = mixColour([58, 61, 66], [96, 99, 104], broad)
      colour = mixColour(colour, [38, 40, 44], (1 - riven) * 0.45)
      return colour
    })
  },

  /** Wood: the grain stretched along the plank. */
  wood(ctx, width, height) {
    paintNoise(ctx, width, height, (x, y) => {
      const grain = periodicFbm(x * 2.5, y * 30, 181, 3, 30, 4)
      const rings = Math.abs(Math.sin((y * 14 + grain * 5) * Math.PI))
      const broad = periodicFbm(x * 2, y * 2, 199, 2, 2, 3)
      let colour = mixColour([138, 102, 66], [178, 141, 98], broad)
      colour = mixColour(colour, [104, 74, 46], Math.pow(rings, 2.2) * 0.6)
      return colour
    })
  },

  /** Subway: a glossy brick with a bevel that catches the light. */
  subway(ctx, width, height) {
    ctx.fillStyle = '#f2efe8'
    ctx.fillRect(0, 0, width, height)

    // A faint sheen across the face, so it does not look like paper.
    const sheen = ctx.createLinearGradient(0, 0, width * 0.7, height)
    sheen.addColorStop(0, 'rgba(255,255,255,0.5)')
    sheen.addColorStop(1, 'rgba(206,201,190,0.45)')
    ctx.fillStyle = sheen
    ctx.fillRect(0, 0, width, height)

    // The bevel: light along the top and left, and a hard shadow along the
    // bottom and right. A soft edge here makes every tile look like a
    // pillow.
    const bevel = Math.round(Math.min(width, height) * 0.05)
    ctx.fillStyle = 'rgba(255,255,255,0.95)'
    ctx.fillRect(0, 0, width, bevel)
    ctx.fillRect(0, 0, bevel, height)
    ctx.fillStyle = 'rgba(122,117,104,0.55)'
    ctx.fillRect(0, height - bevel, width, bevel)
    ctx.fillRect(width - bevel, 0, bevel, height)
    ctx.fillStyle = 'rgba(96,92,82,0.5)'
    ctx.fillRect(0, height - 2, width, 2)
    ctx.fillRect(width - 2, 0, 2, height)
  },

  /** Glazed brick: warmer and deeper than the subway. */
  brick(ctx, width, height) {
    const gradient = ctx.createLinearGradient(0, 0, width, height)
    gradient.addColorStop(0, '#b5755a')
    gradient.addColorStop(0.5, '#a2634a')
    gradient.addColorStop(1, '#8d513b')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)

    const bevel = Math.round(Math.min(width, height) * 0.06)
    ctx.fillStyle = 'rgba(255,225,205,0.4)'
    ctx.fillRect(0, 0, width, bevel)
    ctx.fillRect(0, 0, bevel, height)
    ctx.fillStyle = 'rgba(70,32,22,0.35)'
    ctx.fillRect(0, height - bevel, width, bevel)
    ctx.fillRect(width - bevel, 0, bevel, height)

    // A little mottling in the glaze.
    const image = ctx.getImageData(0, 0, width, height)
    const data = image.data
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const n = (periodicFbm((x / width) * 8, (y / height) * 8, 211, 8, 8, 3) - 0.5) * 26
        const i = (y * width + x) * 4
        data[i] = Math.max(0, Math.min(255, data[i] + n))
        data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n))
        data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n))
      }
    }
    ctx.putImageData(image, 0, 0)
  },

  /** A sheet of mosaic: a grid of tesserae, each a slightly different shade. */
  mosaic(ctx, width, height) {
    const cells = 8
    const cellW = width / cells
    const cellH = height / cells
    for (let row = 0; row < cells; row++) {
      for (let col = 0; col < cells; col++) {
        const n = randomFrom(row * 31 + col * 7 + 5)
        const colour = mixColour([188, 186, 178], [232, 230, 223], n)
        ctx.fillStyle = rgb(colour)
        ctx.fillRect(col * cellW + 1, row * cellH + 1, cellW - 2, cellH - 2)
      }
    }
  },

  /** Penny rounds with the grout showing between them. */
  penny(ctx, width, height, options) {
    ctx.fillStyle = options.groutColor
    ctx.fillRect(0, 0, width, height)
    const cells = 8
    const cellW = width / cells
    const radius = Math.min(cellW, height / cells) * 0.46
    for (let row = 0; row < cells; row++) {
      for (let col = 0; col < cells; col++) {
        const n = randomFrom(row * 53 + col * 17 + 3)
        const cx = (col + 0.5) * cellW
        const cy = (row + 0.5) * (height / cells)
        ctx.beginPath()
        ctx.arc(cx, cy, radius, 0, Math.PI * 2)
        ctx.fillStyle = rgb(mixColour([198, 200, 196], [236, 238, 234], n))
        ctx.fill()
      }
    }
  },

  /** Hexagonal mosaic. */
  hex(ctx, width, height, options) {
    ctx.fillStyle = options.groutColor
    ctx.fillRect(0, 0, width, height)
    const radius = width / 5
    // A hexagon with a point at the top is as wide as it is tall, so the
    // picture has to be cut off at the sides to make room for the row that
    // steps across.
    const rowHeight = radius * 1.5
    const step = radius * Math.sqrt(3)
    const rows = Math.ceil(height / rowHeight) + 2
    const cols = Math.ceil(width / step) + 2
    for (let row = -1; row < rows; row++) {
      for (let col = -1; col < cols; col++) {
        const cx = col * step + (row % 2 === 0 ? 0 : step / 2)
        const cy = row * rowHeight
        const n = randomFrom(row * 41 + col * 23 + 9)
        ctx.beginPath()
        for (let i = 0; i < 6; i++) {
          // A point at the top, which is the shape the spacing above is for.
          const angle = (Math.PI / 3) * i + Math.PI / 6
          const px = cx + radius * Math.cos(angle)
          const py = cy + radius * Math.sin(angle)
          if (i === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.closePath()
        ctx.fillStyle = rgb(mixColour([170, 176, 176], [224, 228, 228], n))
        ctx.fill()
      }
    }
  },

  /** Terrazzo: chips of several colours through a pale matrix. */
  terrazzo(ctx, width, height) {
    ctx.fillStyle = '#e9e6de'
    ctx.fillRect(0, 0, width, height)
    const palette: [number, number, number][] = [
      [176, 168, 156],
      [128, 132, 126],
      [206, 196, 180],
      [92, 96, 104],
      [214, 208, 196],
    ]
    const chips = Math.round((width * height) / 1400)
    for (let i = 0; i < chips; i++) {
      const n = randomFrom(i * 13 + 1)
      const m = randomFrom(i * 29 + 7)
      const cx = n * width
      const cy = m * height
      const size = (0.012 + randomFrom(i * 37 + 3) * 0.022) * width
      const colour = palette[Math.floor(randomFrom(i * 17 + 5) * palette.length) % palette.length]
      ctx.fillStyle = rgb(colour)
      ctx.beginPath()
      const points = 5
      for (let p = 0; p < points; p++) {
        const angle = (Math.PI * 2 * p) / points + randomFrom(i * 11 + p) * 0.6
        const r = size * (0.6 + randomFrom(i * 23 + p) * 0.6)
        const px = cx + Math.cos(angle) * r
        const py = cy + Math.sin(angle) * r
        if (p === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fill()
    }
  },

  /** Polished concrete: broad mottling, fine grain, a few pinholes. */
  concrete(ctx, width, height) {
    paintNoise(ctx, width, height, (x, y) => {
      const broad = periodicFbm(x * 2.5, y * 2.5, 241, 3, 3, 4)
      const fine = periodicFbm(x * 36, y * 36, 257, 36, 36, 2)
      let colour = mixColour([138, 139, 137], [190, 191, 188], broad)
      colour = mixColour(colour, [118, 119, 117], (fine - 0.5) * 0.45 + 0.5)
      return colour
    })
  },

  /**
   * A chequer.
   *
   * The two squares are drawn as one, and the renderer lays them down the
   * other way about on alternate tiles.
   */
  checker(ctx, width, height) {
    ctx.fillStyle = '#f4f2ec'
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = '#2f3134'
    ctx.fillRect(0, 0, width / 2, height / 2)
    ctx.fillRect(width / 2, height / 2, width / 2, height / 2)
  },
}

/**
 * The colours of the chequer, for the renderer.
 */
export const CHECKER_COLOURS = { light: '#f4f2ec', dark: '#2f3134' }

/**
 * Which designs may be turned a little from tile to tile.
 *
 * A veined or a grained material looks right with each tile showing a
 * different piece of the picture, the way a real floor does. A design with
 * something at its edge does not: a bevel or a plank seam has to stay at the
 * edge of the tile, or the wall comes out ragged.
 */
export const DESIGN_TURNS: Record<string, boolean> = {
  plain: false,
  stone: true,
  marble: true,
  slate: true,
  wood: false,
  subway: false,
  brick: false,
  mosaic: false,
  penny: false,
  hex: false,
  terrazzo: true,
  concrete: true,
  checker: false,
}
