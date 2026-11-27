/**
 * Noise, for the tile designs.
 *
 * Everything here is a pure function of a position and a seed, so the same
 * marble comes out the same every time and the texture cannot flicker
 * between one render and the next.
 */

/** A hash of a point on a grid, turned into a number between zero and one. */
export function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2246822519)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h = h ^ (h >>> 16)
  return (h >>> 0) / 4294967295
}

/** The curve that takes the corners of a grid into the middle of it. */
function smooth(t: number): number {
  return t * t * (3 - 2 * t)
}

/**
 * Value noise: a grid of random numbers, smoothed between the points.
 *
 * It goes from zero to one.
 */
export function valueNoise(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const u = smooth(x - x0)
  const v = smooth(y - y0)

  const v00 = hash2(x0, y0, seed)
  const v10 = hash2(x0 + 1, y0, seed)
  const v01 = hash2(x0, y0 + 1, seed)
  const v11 = hash2(x0 + 1, y0 + 1, seed)

  const bottom = v00 + (v10 - v00) * u
  const top = v01 + (v11 - v01) * u
  return bottom + (top - bottom) * v
}

/**
 * Fractal noise: value noise at two sizes, added together.
 *
 * The coarse octave gives the broad tone and the fine one gives the grain.
 * It goes from zero to one.
 */
export function fbm(
  x: number,
  y: number,
  seed: number,
  octaves = 4,
  lacunarity = 2,
  gain = 0.5,
): number {
  let amplitude = 1
  let frequency = 1
  let total = 0
  let weight = 0

  for (let i = 0; i < octaves; i++) {
    total += amplitude * valueNoise(x * frequency, y * frequency, seed + i * 101)
    weight += amplitude
    amplitude *= gain
    frequency *= lacunarity
  }

  return total / weight
}

/**
 * Ridged noise: the same as fractal noise, but folded so the lines are sharp.
 *
 * It is what makes the veins in marble, and it goes from zero to one with
 * the ridges at the top.
 */
export function ridged(x: number, y: number, seed: number, octaves = 4): number {
  let amplitude = 1
  let frequency = 1
  let total = 0
  let weight = 0

  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(2 * valueNoise(x * frequency, y * frequency, seed + i * 37) - 1)
    total += amplitude * n * n
    weight += amplitude
    amplitude *= 0.5
    frequency *= 2
  }

  return total / weight
}

/**
 * Noise with the coordinates pushed about first.
 *
 * It is what stops the veins in marble from looking like they were drawn
 * with a ruler.
 */
export function warped(
  x: number,
  y: number,
  seed: number,
  strength = 1,
  octaves = 4,
): number {
  const dx = (fbm(x, y, seed + 991, 3) - 0.5) * strength
  const dy = (fbm(x, y, seed + 1777, 3) - 0.5) * strength
  return fbm(x + dx, y + dy, seed, octaves)
}

/**
 * A number between zero and one from a seed, with no pattern to it.
 *
 * Used for the one tile in a mosaic that is a slightly different shade.
 */
export function randomFrom(seed: number): number {
  return hash2(seed, seed * 7919 + 13, 20261127)
}

// ---------------------------------------------------------------- periodic noise

/**
 * Noise that repeats itself, so a texture tiles without a seam.
 *
 * The grid of random numbers wraps around at the given period, so the left
 * edge of the picture is the right edge of the picture. Without this the
 * veining in the marble would break at every tile joint, which is the one
 * thing that gives a tiled floor away.
 */
export function periodicValueNoise(
  x: number,
  y: number,
  seed: number,
  periodX: number,
  periodY: number,
): number {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const u = smooth(x - x0)
  const v = smooth(y - y0)

  const wrap = (n: number, period: number): number => ((n % period) + period) % period

  const v00 = hash2(wrap(x0, periodX), wrap(y0, periodY), seed)
  const v10 = hash2(wrap(x0 + 1, periodX), wrap(y0, periodY), seed)
  const v01 = hash2(wrap(x0, periodX), wrap(y0 + 1, periodY), seed)
  const v11 = hash2(wrap(x0 + 1, periodX), wrap(y0 + 1, periodY), seed)

  const bottom = v00 + (v10 - v00) * u
  const top = v01 + (v11 - v01) * u
  return bottom + (top - bottom) * v
}

/**
 * Fractal noise that repeats itself.
 */
export function periodicFbm(
  x: number,
  y: number,
  seed: number,
  periodX: number,
  periodY: number,
  octaves = 4,
): number {
  let amplitude = 1
  let frequency = 1
  let total = 0
  let weight = 0

  for (let i = 0; i < octaves; i++) {
    total +=
      amplitude *
      periodicValueNoise(x * frequency, y * frequency, seed + i * 101, periodX * frequency, periodY * frequency)
    weight += amplitude
    amplitude *= 0.5
    frequency *= 2
  }

  return total / weight
}

/**
 * Ridged noise that repeats itself, for the veins in marble.
 */
export function periodicRidged(
  x: number,
  y: number,
  seed: number,
  periodX: number,
  periodY: number,
  octaves = 4,
): number {
  let amplitude = 1
  let frequency = 1
  let total = 0
  let weight = 0

  for (let i = 0; i < octaves; i++) {
    const n =
      1 -
      Math.abs(
        2 * periodicValueNoise(x * frequency, y * frequency, seed + i * 37, periodX * frequency, periodY * frequency) - 1,
      )
    total += amplitude * n * n
    weight += amplitude
    amplitude *= 0.5
    frequency *= 2
  }

  return total / weight
}

/**
 * Periodic noise with the coordinates pushed about first.
 *
 * The warp is periodic too, so the texture still meets itself at the edges.
 */
export function periodicWarped(
  x: number,
  y: number,
  seed: number,
  periodX: number,
  periodY: number,
  strength = 1,
  octaves = 4,
): number {
  const dx = (periodicFbm(x, y, seed + 991, periodX, periodY, 3) - 0.5) * strength
  const dy = (periodicFbm(x, y, seed + 1777, periodX, periodY, 3) - 0.5) * strength
  return periodicFbm(x + dx, y + dy, seed, periodX, periodY, octaves)
}


/**
 * Turn a number into a colour between two, in the middle of the range.
 *
 * The colours are given as red, green and blue.
 */
export function mixColour(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  const k = t < 0 ? 0 : t > 1 ? 1 : t
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ]
}

/** A colour as a string the canvas understands. */
export function rgb(colour: [number, number, number]): string {
  return `rgb(${colour[0]}, ${colour[1]}, ${colour[2]})`
}
