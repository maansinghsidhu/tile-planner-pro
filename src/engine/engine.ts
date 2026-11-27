import { adviseArea, adviseProject } from './advisor'
import { areaRect, planCuts } from './layout'
import { pickBest, patternFor } from './patterns'
import {
  groutFor,
  levellingBags,
  perimeterMetres,
  thinsetBags,
  trimPieces,
  UNDERLAYMENT_WASTE,
  underlaymentSheets,
  waterproofKits,
} from './materials'
import type {
  Area,
  AreaResult,
  MaterialSettings,
  ProjectResult,
  ProjectTotals,
  RoomModel,
  TileSpec,
  WallSide,
  Warning,
} from './types'

/**
 * The calculation.
 *
 * Everything the app shows comes from here. The engine knows nothing about
 * React or Firebase, which is why it is the part with the most tests.
 */

/** A whole job. */
export interface TileProject {
  areas: Area[]
  tiles: TileSpec[]
  materials: MaterialSettings
}

/** The things a tiler would like to know but that need a price book. */
export interface EngineOptions {
  /** What a box of tile costs, when the user has told us. */
  pricePerBox?: number | null
}

/**
 * The rectangle an area covers.
 *
 * A floor is the room itself. A wall is as long as the wall and as tall as
 * the wall is, and the room's width is not used.
 */
export { areaRect }

/**
 * Work out what one area needs.
 */
export function calculateArea(
  area: Area,
  tile: TileSpec,
  materials: MaterialSettings,
): AreaResult {
  const warnings: Warning[] = []
  const rect = areaRect(area)
  const roomLength = rect.lengthMm
  const roomWidth = rect.widthMm

  const roomAreaSqm = (roomLength * roomWidth) / 1e6

  // The holes come off the area before anything else.
  let cutoutAreaSqm = 0
  for (const hole of area.cutouts) {
    cutoutAreaSqm += (hole.widthMm * hole.heightMm) / 1e6
  }
  const netAreaSqm = Math.max(0, roomAreaSqm - cutoutAreaSqm)

  const pattern = patternFor(area.patternId)

  // The layout. The pattern offers what it can do and the best one wins.
  const layouts = pattern.candidates({
    tileLengthMm: tile.lengthMm,
    tileWidthMm: tile.widthMm,
    groutMm: tile.groutWidthMm,
    roomLengthMm: roomLength,
    roomWidthMm: roomWidth,
    phaseMm: area.phaseMm,
    origin: area.origin,
    cutouts: area.cutouts,
  })

  const layout = pickBest(layouts, area.origin)

  const placements = layout?.placements ?? []
  const cuts = layout?.cuts ?? []

  const fullTiles = placements.filter((p) => !p.cut).length
  const cutTiles = placements.filter((p) => p.cut).length

  // The offcuts. Every cut tile gives a piece back, and sometimes the piece
  // is big enough to lay another cut.
  const offcuts = placements
    .filter((p) => p.cut)
    .map((p) => ({ widthMm: p.offcutWidthMm, heightMm: p.offcutHeightMm }))
  const planned = planCuts(cuts, offcuts)
  const tilesFromLayout = fullTiles + planned.tilesNeeded

  // The tile area, which is what the material is measured against.
  const tileAreaSqm = (tile.lengthMm * tile.widthMm) / 1e6

  // What a plain division of the area would say. Every simple calculator
  // gives this number, and it is always short.
  const naiveTiles = tileAreaSqm > 0 ? Math.ceil(netAreaSqm / tileAreaSqm) : 0

  // The joints. The tiles cover everything except the joints, so what is
  // left over is the joint area.
  const keptAreaSqm = placements.reduce((sum, p) => sum + p.keptAreaSqm, 0)
  const jointAreaSqm = Math.max(0, netAreaSqm - keptAreaSqm)

  // A joint network of one width g has an area of length x g, so the length
  // of the joint follows from its area.
  const jointLengthM =
    tile.groutWidthMm > 0 ? jointAreaSqm / (tile.groutWidthMm / 1000) : 0

  const grout = groutFor(jointAreaSqm, tile.thicknessMm)

  // The waste. The tile that was cut up and thrown away is not the same
  // thing as the joint, which is filled with grout and not lost.
  const materialBoughtSqm = tilesFromLayout * tileAreaSqm
  const discardedAreaSqm = Math.max(0, materialBoughtSqm - keptAreaSqm)
  const layoutWastePct =
    materialBoughtSqm > 0 ? (discardedAreaSqm / materialBoughtSqm) * 100 : 0
  const recommendedWastePct = pattern.typicalWastePct
  const totalWastePct = layoutWastePct + Math.max(0, area.wastePct)
  const tilesToBuy = Math.ceil(tilesFromLayout * (1 + totalWastePct / 100))
  const boxes = tile.tilesPerBox > 0 ? Math.ceil(tilesToBuy / tile.tilesPerBox) : 0

  const result: AreaResult = {
    areaId: area.id,
    areaName: area.name,
    kind: area.kind,
    tileId: tile.id,
    patternId: area.patternId,
    lengthMm: roomLength,
    widthMm: roomWidth,
    areaSqm: roomAreaSqm,
    netAreaSqm,
    fullTiles,
    cutTiles,
    tilesFromLayout,
    naiveTiles,
    jointLengthM,
    groutAreaSqm: jointAreaSqm,
    groutVolumeL: grout.litres,
    groutKg: grout.kg,
    groutBags: grout.bags,
    cuts: cuts.map((c) => ({ ...c, areaId: area.id })),
    offcutsReused: planned.reused,
    discardedAreaSqm,
    layoutWastePct,
    recommendedWastePct,
    totalWastePct,
    tilesToBuy,
    boxes,
    tilesPerBox: tile.tilesPerBox,
    coverageSqm: tilesToBuy * tileAreaSqm,
    tileCost: null,
    placements,
    warnings,
  }

  // What is worth saying about this area.
  result.warnings = adviseArea(area, tile, result, materials)

  return result
}

/**
 * Work out what the whole job needs.
 */
export function calculate(project: TileProject, options: EngineOptions = {}): ProjectResult {
  const warnings: Warning[] = []
  const tileById = new Map(project.tiles.map((t) => [t.id, t]))

  const areas: AreaResult[] = []
  for (const area of project.areas) {
    if (!area.enabled) continue
    const tile = tileById.get(area.tileId)
    if (!tile) {
      warnings.push({
        level: 'error',
        code: 'missing_tile',
        message: `"${area.name}" has no tile, so it was left out.`,
      })
      continue
    }
    const result = calculateArea(area, tile, project.materials)
    areas.push(result)
    warnings.push(...result.warnings)
  }

  const totals: ProjectTotals = {
    areaSqm: areas.reduce((s, a) => s + a.netAreaSqm, 0),
    tiles: areas.reduce((s, a) => s + a.tilesToBuy, 0),
    boxes: areas.reduce((s, a) => s + a.boxes, 0),
    groutKg: areas.reduce((s, a) => s + a.groutKg, 0),
    groutBags: areas.reduce((s, a) => s + a.groutBags, 0),
    mortarBags: 0,
    levellingBags: 0,
    underlaymentSqm: 0,
    underlaymentSheets: 0,
    waterproofSqm: 0,
    waterproofKits: 0,
    perimeterM: areas.reduce((s, a) => s + perimeterMetres(a.lengthMm, a.widthMm), 0),
    trimPieces: 0,
    tileCost: null,
    totalCost: null,
  }

  // The mortar and the underlayment are worked out on the whole area, not
  // area by area, because a bag covers the whole job.
  let longestTileMm = 0
  for (const area of project.areas) {
    const tile = tileById.get(area.tileId)
    if (tile) longestTileMm = Math.max(longestTileMm, tile.lengthMm)
  }
  totals.mortarBags = thinsetBags(totals.areaSqm, project.materials.trowel, longestTileMm)

  // The underlayment goes under the floors and the showers.
  const floorArea = areas
    .filter((a) => a.kind === 'floor' || a.kind === 'shower')
    .reduce((s, a) => s + a.netAreaSqm, 0)
  totals.underlaymentSqm = floorArea * (1 + UNDERLAYMENT_WASTE)
  totals.underlaymentSheets = underlaymentSheets(floorArea, project.materials.underlayment)
  totals.levellingBags =
    project.materials.underlayment === 'levelling' ? levellingBags(floorArea) : 0

  // The waterproofing goes where it gets wet.
  if (project.materials.waterproof) {
    totals.waterproofSqm = areas
      .filter((a) => a.kind === 'shower' || a.kind === 'floor')
      .reduce((s, a) => s + a.netAreaSqm, 0)
    totals.waterproofKits = waterproofKits(totals.waterproofSqm)
  }

  // The trim is measured along the edges of everything that is tiled.
  totals.trimPieces = trimPieces(totals.perimeterM)

  if (options.pricePerBox != null && options.pricePerBox > 0) {
    let cost = 0
    let known = true
    for (const area of areas) {
      const tile = tileById.get(area.tileId)
      if (!tile) {
        known = false
        break
      }
      cost += area.boxes * options.pricePerBox
    }
    if (known) {
      totals.tileCost = cost
      totals.totalCost = cost
    }
  }

  // What is worth saying about the job as a whole.
  warnings.push(...adviseProject(project.areas, tileById, project.materials, areas))

  return { areas, totals, warnings }
}

/**
 * Group a flat list of areas into the rooms they belong to.
 *
 * The walls of a room are all the same height, so the walls are grouped by
 * their height and a floor joins the group of walls that matches it. A floor
 * with no height of its own joins the largest group of walls, and anything
 * left over is a room of its own.
 */
export function groupIntoRooms(areas: Area[]): RoomModel[] {
  const enabled = areas.filter((a) => a.enabled)
  const floors = enabled.filter((a) => a.kind === 'floor' || a.kind === 'shower')
  const walls = enabled.filter(
    (a) => (a.kind === 'wall' || a.kind === 'backsplash') && a.side,
  )

  // The walls, grouped by the height they are.
  const wallGroups = new Map<number, Area[]>()
  for (const wall of walls) {
    const height = wall.heightMm ?? 0
    const group = wallGroups.get(height)
    if (group) group.push(wall)
    else wallGroups.set(height, [wall])
  }

  const rooms: RoomModel[] = []
  const claimed = new Set<number>()

  for (const floor of floors) {
    // The group of walls whose height is nearest to the floor's own.
    let best: { height: number; group: Area[] } | null = null
    for (const [height, group] of wallGroups) {
      if (claimed.has(height)) continue
      if (!best || group.length > best.group.length) best = { height, group }
    }

    if (best) {
      claimed.add(best.height)
      rooms.push({
        id: `room-${floor.id}`,
        name: floor.name,
        floorAreaId: floor.id,
        walls: best.group.map((w) => ({ side: w.side as WallSide, areaId: w.id })),
        heightMm: best.height,
        lengthMm: floor.lengthMm,
        widthMm: floor.widthMm,
      })
    } else {
      rooms.push({
        id: `room-${floor.id}`,
        name: floor.name,
        floorAreaId: floor.id,
        walls: [],
        heightMm: floor.heightMm ?? 0,
        lengthMm: floor.lengthMm,
        widthMm: floor.widthMm,
      })
    }
  }

  // Any walls that no floor claimed are a room of their own.
  for (const [height, group] of wallGroups) {
    if (claimed.has(height)) continue
    const first = group[0]
    rooms.push({
      id: `room-${first.id}`,
      name: first.name,
      floorAreaId: null,
      walls: group.map((w) => ({ side: w.side as WallSide, areaId: w.id })),
      heightMm: height,
      lengthMm: first.lengthMm,
      widthMm: first.widthMm,
    })
  }

  return rooms
}
