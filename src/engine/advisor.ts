import { areaRect } from './layout'
import { mmToIn } from './units'
import type { Area, AreaResult, MaterialSettings, TileSpec, Warning } from './types'

/**
 * The advice.
 *
 * It runs on the device, costs nothing and works with no signal. The rules
 * are the ones a tiler would say out loud when they looked at the job.
 */

/**
 * Everything worth saying about one area.
 */
export function adviseArea(
  area: Area,
  tile: TileSpec,
  result: AreaResult,
  materials: MaterialSettings,
): Warning[] {
  const warnings: Warning[] = []
  const rect = areaRect(area)
  const roomIn = rect.lengthMm / 25.4
  const roomWideIn = rect.widthMm / 25.4
  const tileIn = mmToIn(tile.lengthMm)
  const shortestSideIn = Math.min(roomIn, roomWideIn)

  // A big tile in a small room means a lot of cutting.
  if (tileIn >= 18 && shortestSideIn < tileIn * 1.6) {
    warnings.push({
      level: 'warn',
      code: 'large_tile_small_room',
      message: `A ${tile.nominalInches ?? `${tileIn}"`} tile in a room ${shortestSideIn.toFixed(
        0,
      )} inches across means every row is cut on both sides. A smaller tile would waste less.`,
    })
  }

  // A tile that does not divide the room goes round it.
  if (result.cutTiles > 0 && result.fullTiles > 0) {
    const cutShare = result.cutTiles / result.placements.length
    if (cutShare > 0.5) {
      warnings.push({
        level: 'warn',
        code: 'most_tiles_cut',
        message: `${result.cutTiles} of the ${result.placements.length} tiles in this area are cut. Centring the pattern usually makes it look better.`,
      })
    }
  }

  // The joint has to be wide enough for the tile to move.
  if (tileIn >= 24 && tile.groutWidthMm < 3.175) {
    warnings.push({
      level: 'warn',
      code: 'narrow_joint_large_tile',
      message: `A ${tile.nominalInches ?? `${tileIn}"`} tile moves more than a small one. A 1/8 inch joint is the usual minimum, and 1/4 inch is better still.`,
    })
  }

  // The herringbone needs a tile of the right shape.
  if (area.patternId === 'herringbone') {
    const ratio = tile.lengthMm / tile.widthMm
    if (Math.abs(ratio - Math.round(ratio)) > 0.02 || Math.round(ratio) < 2) {
      warnings.push({
        level: 'warn',
        code: 'herringbone_needs_ratio',
        message: 'Herringbone needs a tile that is two or three times as long as it is wide. This tile is laid in a grid instead.',
      })
    }
  }

  // A wet area needs the right things under it.
  const wet = area.kind === 'shower'
  if (wet) {
    if (!materials.waterproof) {
      warnings.push({
        level: 'error',
        code: 'no_waterproofing',
        message: 'A shower needs waterproofing under the tile. Turn it on in the materials.',
      })
    }
    if (materials.underlayment === 'none') {
      warnings.push({
        level: 'warn',
        code: 'no_backer_board',
        message: 'A shower needs a backer board under the tile. Cement board is the usual choice.',
      })
    }
    if (tile.finish === 'polished' || tile.finish === 'glossy') {
      warnings.push({
        level: 'warn',
        code: 'slippery_finish',
        message: 'A polished or glossy tile is slippery when it is wet. A matte or textured tile is the safe choice in a shower.',
      })
    }
  }

  // Large format tile over a wooden floor.
  if (area.kind === 'floor' && tileIn >= 18 && materials.underlayment === 'plywood') {
    warnings.push({
      level: 'warn',
      code: 'large_tile_floor',
      message: `A ${tileIn}" tile over a wooden floor can flex and crack. Cement board or a membrane under it makes it safe.`,
    })
  }

  // Not enough waste for the pattern.
  if (area.wastePct < result.recommendedWastePct) {
    warnings.push({
      level: 'info',
      code: 'waste_below_recommended',
      message: `This pattern normally needs about ${result.recommendedWastePct.toFixed(
        0,
      )} percent on top of what the layout already wastes. You have ${area.wastePct.toFixed(0)} percent.`,
    })
  }

  // A wall that is taller than it is long is worth a look.
  if (area.kind === 'wall' && rect.widthMm > rect.lengthMm * 3) {
    warnings.push({
      level: 'info',
      code: 'tall_wall',
      message: 'This wall is much taller than it is wide. Check that the tile size suits the height.',
    })
  }

  return warnings
}

/**
 * Everything worth saying about the whole job.
 */
export function adviseProject(
  areas: Area[],
  tiles: Map<string, TileSpec>,
  materials: MaterialSettings,
  results: AreaResult[],
): Warning[] {
  const warnings: Warning[] = []

  if (areas.filter((a) => a.enabled).length === 0) {
    warnings.push({
      level: 'error',
      code: 'no_areas',
      message: 'There is nothing to calculate. Add a floor or a wall.',
    })
    return warnings
  }

  // The same tile in two places is normal. Two tiles that clash is not.
  const distinct = new Set(
    areas.filter((a) => a.enabled).map((a) => a.tileId),
  )
  if (distinct.size > 4) {
    warnings.push({
      level: 'info',
      code: 'many_tiles',
      message: `This job uses ${distinct.size} different tiles. Check that they are meant to go together.`,
    })
  }

  // Grout has to match between the areas that meet.
  const jointWidths = new Set<number>()
  for (const area of areas) {
    if (!area.enabled) continue
    const tile = tiles.get(area.tileId)
    if (tile) jointWidths.add(Math.round(tile.groutWidthMm * 100))
  }
  if (jointWidths.size > 1) {
    warnings.push({
      level: 'warn',
      code: 'mismatched_joints',
      message: 'Two areas use a different grout joint. Where they meet, the joint has to be the same width.',
    })
  }

  // Grout colour has to match too.
  const colours = new Set<string>()
  for (const area of areas) {
    if (!area.enabled) continue
    const tile = tiles.get(area.tileId)
    if (tile) colours.add(tile.groutColor.toLowerCase())
  }
  if (colours.size > 1) {
    warnings.push({
      level: 'info',
      code: 'mismatched_grout',
      message: 'Two areas use a different grout colour. That is a choice, not a mistake, but it is worth being sure.',
    })
  }

  if (materials.underlayment === 'none' && results.some((r) => r.kind === 'floor')) {
    warnings.push({
      level: 'info',
      code: 'no_underlayment',
      message: 'No underlayment is set. Most floors want at least a levelling compound.',
    })
  }

  return warnings
}
