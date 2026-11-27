import { describe, expect, it } from 'vitest'
import {
  allPresets,
  customTile,
  DEFAULT_GROUT_MM,
  GROUT_WIDTHS_MM,
  NOMINAL_SHORTFALL,
  tileFromPreset,
  typicalThickness,
  TILE_PRESETS,
} from './tiles'

describe('the catalogue', () => {
  it('has a preset for the sizes that are sold', () => {
    const ids = allPresets().map((p) => p.id)
    expect(ids).toContain('square-12')
    expect(ids).toContain('square-18')
    expect(ids).toContain('rect-12x24')
    expect(ids).toContain('mosaic-4')
  })

  it('has no two presets with the same id', () => {
    const ids = allPresets().map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('gives every preset a name, a size and a box', () => {
    for (const preset of TILE_PRESETS) {
      expect(preset.name.length).toBeGreaterThan(0)
      expect(preset.nominalInches.length).toBeGreaterThan(0)
      expect(preset.lengthMm).toBeGreaterThan(0)
      expect(preset.widthMm).toBeGreaterThan(0)
      expect(preset.thicknessMm).toBeGreaterThan(0)
      expect(preset.tilesPerBox).toBeGreaterThan(0)
      expect(preset.designId.length).toBeGreaterThan(0)
    }
  })

  it('makes every tile a little smaller than the size it is sold as', () => {
    // A twelve inch tile comes out at about 11.8 inches, and every simple
    // calculator gets this wrong.
    const twelve = TILE_PRESETS.find((p) => p.id === 'square-12')!
    expect(twelve.lengthMm).toBeCloseTo(304.8 * NOMINAL_SHORTFALL, 0)
    expect(twelve.lengthMm).toBeLessThan(304.8)
  })

  it('keeps the long side longer than the short one', () => {
    for (const preset of TILE_PRESETS) {
      expect(preset.lengthMm).toBeGreaterThanOrEqual(preset.widthMm)
    }
  })
})

describe('turning a preset into a tile', () => {
  it('keeps the name and the nominal size', () => {
    const tile = tileFromPreset(TILE_PRESETS[0])
    expect(tile.name).toBe(TILE_PRESETS[0].name)
    expect(tile.nominalInches).toBe(TILE_PRESETS[0].nominalInches)
  })

  it('starts with a sensible joint and colour', () => {
    const tile = tileFromPreset(TILE_PRESETS[0])
    expect(tile.groutWidthMm).toBe(DEFAULT_GROUT_MM)
    expect(tile.groutColor).toMatch(/^#[0-9a-f]{6}$/i)
  })
})

describe('the joints that are sold', () => {
  it('are sixteenths of an inch and up', () => {
    for (const joint of GROUT_WIDTHS_MM) {
      expect(joint.mm).toBeGreaterThan(0)
      expect(joint.label).toMatch(/"/)
    }
    expect(GROUT_WIDTHS_MM[0].mm).toBeCloseTo(1.5875, 6)
    expect(GROUT_WIDTHS_MM.some((j) => j.mm === 3.175)).toBe(true)
  })
})

describe('a tile of your own', () => {
  it('starts at twelve inches square', () => {
    const tile = customTile()
    expect(tile.lengthMm).toBeCloseTo(304.8, 6)
    expect(tile.widthMm).toBeCloseTo(304.8, 6)
    expect(tile.id.length).toBeGreaterThan(0)
  })
})

describe('the usual thickness', () => {
  it('is thicker for stone than for ceramic', () => {
    expect(typicalThickness('stone')).toBeGreaterThan(typicalThickness('ceramic'))
    expect(typicalThickness('porcelain')).toBeGreaterThan(typicalThickness('mosaic'))
  })
})
