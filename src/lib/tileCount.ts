/**
 * Counting the tiles in a photo, on the phone.
 *
 * A tiled wall is a set of evenly spaced vertical grout lines. Each line is
 * one dark-to-light edge where the joint is, and the tile faces between them
 * are flat. So the grout lines are the strongest edges of one direction, and
 * counting them is arithmetic rather than a question for a model.
 *
 * It is a guide, not a measurement: it says how many tiles it can see and how
 * sure it is. The user confirms it, and a known length in the picture gives
 * the rest.
 */

/** A decoded image, in the shape the browser hands over. */
export interface ImagePixels {
  width: number
  height: number
  /** RGBA, four bytes a pixel. */
  data: Uint8ClampedArray
}

/** What the phone made of a photo. */
export interface TileCount {
  /** How many grout lines were found. */
  lines: number
  /** How far apart they are, in pixels. */
  spacingPx: number
  /** How sure we are, from 0 to 1. */
  confidence: number
  /** Where the lines are, in pixels, so the picture can show them. */
  edges: number[]
}

/** How much of the strongest edge a weak edge has to reach. */
const MIN_STRENGTH = 0.3

/**
 * The smallest step a real joint makes, in grey levels, averaged down the
 * height of the picture.
 */
const MIN_STEP = 6

function grey(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b
}

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/** The median absolute deviation, which does not care about the outliers. */
function medianAbsoluteDeviation(values: number[], centre: number): number {
  return median(values.map((v) => Math.abs(v - centre)))
}

/**
 * The edges of one direction that stand out, and where they are.
 */
function standOutEdges(
  step: Float64Array,
  width: number,
  direction: 1 | -1,
  threshold: number,
): number[] {
  const energy = new Float64Array(width)
  for (let x = 0; x < width; x++) energy[x] = Math.abs(step[x])

  const edges: number[] = []
  for (let x = 1; x < width - 1; x++) {
    if (Math.sign(step[x]) !== direction) continue
    const e = energy[x]
    if (e < threshold) continue
    if (e >= energy[x - 1] && e > energy[x + 1]) edges.push(x)
  }
  return edges
}

/**
 * How evenly the lines are spaced.
 *
 * Tiles are in a row, so an uneven set of edges is probably not tiles at all.
 */
function evenness(edges: number[]): number {
  if (edges.length < 3) return 0
  const gaps: number[] = []
  for (let i = 1; i < edges.length; i++) gaps.push(edges[i] - edges[i - 1])
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
  if (mean <= 0) return 0
  const spread = Math.sqrt(
    gaps.reduce((sum, g) => sum + (g - mean) ** 2, 0) / gaps.length,
  )
  return Math.max(0, Math.min(1, 1 - spread / mean))
}

/**
 * Count the grout lines in a photo.
 */
export function countTiles(image: ImagePixels): TileCount {
  const { width, height, data } = image
  if (width < 8 || height < 8) return { lines: 0, spacingPx: 0, confidence: 0, edges: [] }

  // The mean step at each column boundary, and whether it is a dark-to-light
  // edge or a light-to-dark one.
  const step = new Float64Array(width - 1)
  for (let x = 0; x < width - 1; x++) {
    let sum = 0
    for (let y = 0; y < height; y++) {
      const a = (y * width + x) * 4
      const b = (y * width + x + 1) * 4
      sum += grey(data[a], data[a + 1], data[a + 2]) - grey(data[b], data[b + 1], data[b + 2])
    }
    step[x] = sum / height
  }

  const energy = Array.from(step, Math.abs)
  const centre = median(energy)
  const spread = medianAbsoluteDeviation(energy, centre)
  const strongest = Math.max(...energy)
  if (strongest <= 0) return { lines: 0, spacingPx: 0, confidence: 0, edges: [] }

  // A joint in a real photo is a strong step even averaged down the height.
  // A picture that is only noise has nothing like that, and without this it
  // would find a hundred "grout lines" in a flat wall.
  if (strongest < MIN_STEP) return { lines: 0, spacingPx: 0, confidence: 0, edges: [] }

  // Most of a photo is flat, so the threshold leans on the strongest edge.
  const threshold = Math.max(centre + 3 * spread, MIN_STRENGTH * strongest)

  // A joint is either darker or lighter than the tile faces, and the lines
  // show on one side. Take the side that shows more.
  const dark = standOutEdges(step, width, 1, threshold)
  const light = standOutEdges(step, width, -1, threshold)
  const edges = dark.length >= light.length ? dark : light

  if (edges.length === 0) return { lines: 0, spacingPx: 0, confidence: 0, edges: [] }

  const gaps: number[] = []
  for (let i = 1; i < edges.length; i++) gaps.push(edges[i] - edges[i - 1])
  const spacingPx = gaps.length > 0 ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0

  return { lines: edges.length, spacingPx, confidence: evenness(edges), edges }
}

/**
 * How many tiles there are across, given the grout lines that were found.
 *
 * A line between two tiles means one more tile than lines, unless the first
 * line is right at the edge of the picture, which is the case when the wall
 * runs past the frame.
 */
export function tilesAcross(count: TileCount, edgeTouching = true): number {
  if (count.lines === 0) return 0
  return count.lines + (edgeTouching ? 0 : 1)
}

/**
 * Turn a photo into the pixels the counter reads.
 *
 * The photo is scaled down first: a phone camera gives twelve megapixels and
 * the counting only needs to see the lines, not the detail.
 */
export function pixelsFromCanvas(
  canvas: HTMLCanvasElement,
  width: number,
): ImagePixels | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(canvas, 0, 0, width, Math.round((canvas.height / canvas.width) * width))
  const image = ctx.getImageData(0, 0, width, Math.round((canvas.height / canvas.width) * width))
  return { width: image.width, height: image.height, data: image.data }
}
