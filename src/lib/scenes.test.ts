import { describe, expect, it } from 'vitest'
import { buildScenes } from './scenes'
import { defaultProject, projectResult } from '@/data/presets'

describe('the drawings for a project', () => {
  it('puts a floor and a wall in one room', () => {
    const project = defaultProject()
    const result = projectResult(project)
    const scenes = buildScenes(result, project.areas, project.tiles)
    expect(scenes.length).toBe(1)
    expect(scenes[0].floor).not.toBeNull()
    expect(scenes[0].walls.length).toBe(1)
  })

  it('knows which side the wall is on', () => {
    const project = defaultProject()
    const result = projectResult(project)
    const scenes = buildScenes(result, project.areas, project.tiles)
    const wall = scenes[0].walls[0]
    expect(wall.placement).toEqual({ kind: 'wall', side: 'north' })
  })

  it('leaves a room with no floor empty', () => {
    const project = defaultProject()
    project.areas = project.areas.filter((a) => a.kind !== 'floor')
    const result = projectResult(project)
    const scenes = buildScenes(result, project.areas, project.tiles)
    expect(scenes[0].floor).toBeNull()
  })

  it('brings every tile of the floor across', () => {
    const project = defaultProject()
    const result = projectResult(project)
    const scenes = buildScenes(result, project.areas, project.tiles)
    const floor = scenes[0].floor!
    const area = result.areas.find((a) => a.areaId === project.areas[0].id)!
    expect(floor.tiles.length).toBe(area.placements.length)
  })

  it('has no scenes for a project with no areas', () => {
    const project = defaultProject()
    project.areas = []
    const result = projectResult(project)
    expect(buildScenes(result, project.areas, project.tiles)).toEqual([])
  })
})
