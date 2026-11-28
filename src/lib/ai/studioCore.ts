import { allPatterns } from '@/engine'
import { TILE_PRESETS } from '@/engine/tiles'
import { numberInRange, strings } from './advisorCore'
import type { DesignAnswer, DesignProposal, RoomReading, TileReading } from './types'

/**
 * The parts of the studio that are pure arithmetic.
 *
 * The server clamps the shape of an answer. This clamps it again, and it
 * clamps it to what is physically possible, so a bad number can never reach
 * the calculator and a proposal the app cannot lay is never shown.
 */

/** The tile ids the app can lay. */
export function tileIds(): string[] {
  return TILE_PRESETS.map((p) => p.id)
}

/** The pattern ids the app can lay. */
export function patternIds(): string[] {
  return allPatterns().map((p) => p.id)
}

/** A hex colour, or nothing. */
function hexColour(value: unknown): string {
  if (typeof value !== 'string') return ''
  const clean = value.trim().toLowerCase()
  return /^#[0-9a-f]{6}$/.test(clean) ? clean : ''
}

/**
 * Read a room measurement.
 *
 * A room is not forty metres long. If the model says it is, it is wrong, and
 * the answer is better as nothing than as a number the user would order from.
 */
export function normaliseRoom(raw: Partial<RoomReading> | undefined): RoomReading {
  return {
    // A room is not forty metres long. The largest that is tiled is a hall,
    // and this is generous.
    lengthMm: numberInRange(raw?.lengthMm, 300, 20_000),
    widthMm: numberInRange(raw?.widthMm, 300, 20_000),
    heightMm: numberInRange(raw?.heightMm, 100, 6000),
    openings: Array.isArray(raw?.openings)
      ? raw.openings
          .filter((o): o is { name: string; widthMm: number; heightMm: number } => !!o)
          .map((o) => ({
            name: typeof o.name === 'string' ? o.name : '',
            widthMm: numberInRange(o.widthMm, 0, 5000),
            heightMm: numberInRange(o.heightMm, 0, 5000),
          }))
          .filter((o) => o.name.length > 0)
      : [],
    confidence:
      raw?.confidence === 'high' || raw?.confidence === 'medium' ? raw.confidence : 'low',
    notes: typeof raw?.notes === 'string' ? raw.notes : '',
  }
}

/**
 * Read a tile measurement.
 *
 * A tile is not two metres across.
 */
export function normaliseTile(raw: Partial<TileReading> | undefined): TileReading {
  return {
    // A tile is not two metres across. The largest that is sold is about
    // 1.2 m, and this is generous.
    lengthMm: numberInRange(raw?.lengthMm, 10, 1500),
    widthMm: numberInRange(raw?.widthMm, 10, 1500),
    thicknessMm: numberInRange(raw?.thicknessMm, 1, 50),
    material: typeof raw?.material === 'string' ? raw.material : '',
    finish: typeof raw?.finish === 'string' ? raw.finish : '',
    isNominal: raw?.isNominal === true,
    confidence:
      raw?.confidence === 'high' || raw?.confidence === 'medium' ? raw.confidence : 'low',
    notes: typeof raw?.notes === 'string' ? raw.notes : '',
  }
}

/**
 * Read a design proposal.
 *
 * A proposal that names a tile the app cannot lay is no use, so it is dropped
 * rather than shown.
 */
export function normaliseProposal(
  raw: Partial<DesignProposal> | undefined,
  allowedTiles: string[],
  allowedPatterns: string[],
): DesignProposal | null {
  const tileId = typeof raw?.tileId === 'string' ? raw.tileId : ''
  if (!allowedTiles.includes(tileId)) return null
  const patternId = typeof raw?.patternId === 'string' ? raw.patternId : ''

  return {
    name: typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim() : 'A design',
    tileId,
    patternId: allowedPatterns.includes(patternId) ? patternId : 'stack',
    groutColor: hexColour(raw?.groutColor) || '#cfc8ba',
    groutWidthMm: numberInRange(raw?.groutWidthMm, 1.5, 6.5) || 3.175,
    trim: typeof raw?.trim === 'string' ? raw.trim : '',
    palette: strings(raw?.palette)
      .map((c) => hexColour(c))
      .filter((c) => c.length > 0),
    whyItWorks: typeof raw?.whyItWorks === 'string' ? raw.whyItWorks : '',
  }
}

/**
 * Read the studio's answer.
 */
export function normaliseDesign(
  raw: { proposals?: unknown[]; notes?: string } | undefined,
  allowedTiles: string[],
  allowedPatterns: string[],
): DesignAnswer {
  const proposals = Array.isArray(raw?.proposals)
    ? raw.proposals
        .map((p) =>
          normaliseProposal(p as Partial<DesignProposal>, allowedTiles, allowedPatterns),
        )
        .filter((p): p is DesignProposal => p !== null)
    : []
  return {
    proposals: proposals.slice(0, 3),
    notes: typeof raw?.notes === 'string' ? raw.notes : '',
  }
}
