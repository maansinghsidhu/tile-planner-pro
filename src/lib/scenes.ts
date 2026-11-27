import { groupIntoRooms, type Area, type AreaResult, type ProjectResult, type TileSpec } from '@/engine'
import { buildScene, type SceneRoom, type SceneSurface } from '@/render'

/**
 * The drawings for a project.
 *
 * The engine counts every area on its own. The room view needs the floor and
 * the walls of a room put together, so the areas are grouped into rooms and
 * each one is turned into a scene.
 */
export function buildScenes(
  result: ProjectResult,
  areas: Area[],
  tiles: TileSpec[],
): SceneRoom[] {
  const tileById = new Map(tiles.map((t) => [t.id, t]))
  const resultById = new Map(result.areas.map((a) => [a.areaId, a]))
  const areaById = new Map(areas.map((a) => [a.id, a]))

  const sceneFor = (areaId: string): SceneSurface | null => {
    const area = areaById.get(areaId)
    const areaResult = resultById.get(areaId)
    if (!area || !areaResult) return null
    const tile = tileById.get(area.tileId)
    if (!tile) return null
    const placement =
      area.kind === 'floor' || area.kind === 'shower'
        ? ({ kind: 'floor' } as const)
        : ({ kind: 'wall', side: area.side ?? 'north' } as const)
    return buildScene(areaResult, tile, placement)
  }

  return groupIntoRooms(areas).map((room) => {
    const floor = room.floorAreaId ? sceneFor(room.floorAreaId) : null
    const walls = room.walls
      .map((w) => ({ side: w.side, surface: sceneFor(w.areaId) }))
      .filter((w): w is { side: typeof w.side; surface: SceneSurface } => w.surface !== null)

    return {
      id: room.id,
      name: room.name,
      lengthMm: room.lengthMm,
      widthMm: room.widthMm,
      heightMm: room.heightMm,
      floor,
      walls: walls.map((w) => w.surface),
    }
  })
}

/** The result of one area, for the screens that show a single one. */
export function resultFor(result: ProjectResult, areaId: string): AreaResult | undefined {
  return result.areas.find((a) => a.areaId === areaId)
}
