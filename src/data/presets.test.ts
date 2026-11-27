import { describe, expect, it } from 'vitest'
import { calculate } from '@/engine'
import { defaultProject, defaultTiles, PROJECT_PRESETS, presetFor, projectResult, withPriceId } from './presets'
import { priceIdForMaterial } from './prices'

describe('the starting points', () => {
  it('are all valid projects', () => {
    for (const preset of PROJECT_PRESETS) {
      const project = preset.build()
      expect(project.areas.length).toBeGreaterThan(0)
      expect(project.tiles.length).toBeGreaterThan(0)
      const result = projectResult(project)
      expect(result.areas.length).toBe(project.areas.length)
      expect(result.totals.tiles).toBeGreaterThan(0)
    }
  })

  it('all lay out without overlapping', () => {
    for (const preset of PROJECT_PRESETS) {
      const project = preset.build()
      for (const area of project.areas) {
        const tile = project.tiles.find((t) => t.id === area.tileId)
        if (!tile) continue
        const result = calculate({
          areas: [area],
          tiles: [tile],
          materials: project.materials,
        })
        const kept = result.areas[0].placements.reduce((s, p) => s + p.keptAreaSqm, 0)
        // The tiles cover the room, less the joint.
        expect(kept).toBeLessThanOrEqual(result.areas[0].netAreaSqm + 0.001)
        expect(kept).toBeGreaterThan(result.areas[0].netAreaSqm * 0.9)
      }
    }
  })

  it('all give the tile a price', () => {
    for (const preset of PROJECT_PRESETS) {
      for (const tile of preset.build().tiles) {
        expect(tile.priceId).toBeTruthy()
      }
    }
  })

  it('falls back to the first one', () => {
    expect(presetFor('nothing').id).toBe(PROJECT_PRESETS[0].id)
  })
})

describe('the default job', () => {
  it('is a bathroom', () => {
    const project = defaultProject()
    expect(project.areas.length).toBe(2)
    expect(project.areas[0].kind).toBe('floor')
    expect(project.areas[1].kind).toBe('wall')
    expect(project.areas[1].side).toBe('north')
  })

  it('starts in metric', () => {
    expect(defaultProject().units).toBe('metric')
  })

  it('starts with two tiles that are priced', () => {
    const tiles = defaultTiles()
    expect(tiles.length).toBe(2)
    for (const tile of tiles) expect(tile.priceId).toBeTruthy()
  })
})

describe('giving a tile its price', () => {
  it('works out the price from the material', () => {
    const tile = withPriceId({
      id: 't',
      name: 'A tile',
      lengthMm: 304.8,
      widthMm: 304.8,
      thicknessMm: 9.5,
      material: 'stone',
      finish: 'matte',
      tilesPerBox: 11,
      groutColor: '#cfc8ba',
      groutWidthMm: 3.175,
    })
    expect(tile.priceId).toBe(priceIdForMaterial('stone', 304.8))
  })

  it('leaves a tile that already has one alone', () => {
    const tile = withPriceId({
      id: 't',
      name: 'A tile',
      lengthMm: 304.8,
      widthMm: 304.8,
      thicknessMm: 9.5,
      material: 'stone',
      finish: 'matte',
      tilesPerBox: 11,
      groutColor: '#cfc8ba',
      groutWidthMm: 3.175,
      priceId: 'tile.glass',
    })
    expect(tile.priceId).toBe('tile.glass')
  })
})
