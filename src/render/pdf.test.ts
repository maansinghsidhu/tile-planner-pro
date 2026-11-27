import { describe, expect, it } from 'vitest'
import { calculate } from '@/engine'
import { tileFromPreset, TILE_PRESETS } from '@/engine/tiles'
import { buildScene, type SceneRoom } from './scene'
import { buildLayoutSheet } from './pdf'

const tile = tileFromPreset(TILE_PRESETS.find((p) => p.id === 'rect-12x24')!)

function surfaceFor(patternId: string, kind: 'floor' | 'wall', side?: 'north' | 'west') {
  const area = {
    id: `a-${patternId}-${kind}`,
    name: kind === 'floor' ? 'Floor' : 'North wall',
    kind,
    lengthMm: 3000,
    widthMm: 2400,
    heightMm: kind === 'wall' ? 2400 : undefined,
    side,
    tileId: tile.id,
    patternId: patternId as never,
    origin: 'corner' as const,
    phaseMm: 0,
    wastePct: 10,
    cutouts: [],
    enabled: true,
  }
  const result = calculate({
    areas: [area],
    tiles: [tile],
    materials: {
      trowel: '1/2x1/2' as const,
      underlayment: 'cement-board' as const,
      waterproof: false,
      edgeTrim: false,
    },
  }).areas[0]
  return buildScene(
    result,
    tile,
    kind === 'floor' ? { kind: 'floor' } : { kind: 'wall', side: side ?? 'north' },
  )
}

function room(): SceneRoom {
  return {
    id: 'room-1',
    name: 'Bathroom',
    lengthMm: 3000,
    widthMm: 2400,
    heightMm: 2400,
    floor: surfaceFor('herringbone', 'floor'),
    walls: [surfaceFor('stack', 'wall', 'north')],
  }
}

describe('the layout sheet', () => {
  it('builds a document', () => {
    const sheet = buildLayoutSheet(room(), { projectName: 'Bathroom' })
    expect(sheet).toBeTruthy()
  })

  it('writes a real PDF', () => {
    const output = buildLayoutSheet(room(), { projectName: 'Bathroom' }).output('arraybuffer')
    const bytes = new Uint8Array(output)
    expect(String.fromCharCode(...bytes.slice(0, 5))).toBe('%PDF-')
    expect(bytes.length).toBeGreaterThan(1000)
  })

  it('has a page for the room', () => {
    const sheet = buildLayoutSheet(room(), { projectName: 'Bathroom' })
    expect(sheet.getNumberOfPages()).toBeGreaterThanOrEqual(1)
  })

  it('copes with a room that has no floor', () => {
    const bare: SceneRoom = {
      id: 'room-2',
      name: 'A wall',
      lengthMm: 3000,
      widthMm: 2400,
      heightMm: 2400,
      floor: null,
      walls: [surfaceFor('stack', 'wall', 'north')],
    }
    const sheet = buildLayoutSheet(bare, { projectName: 'A wall' })
    expect(sheet.getNumberOfPages()).toBeGreaterThanOrEqual(1)
  })

  it('copes with a room that has nothing in it', () => {
    const empty: SceneRoom = {
      id: 'room-3',
      name: 'Nothing',
      lengthMm: 0,
      widthMm: 0,
      heightMm: 0,
      floor: null,
      walls: [],
    }
    const sheet = buildLayoutSheet(empty, { projectName: 'Nothing' })
    expect(sheet.getNumberOfPages()).toBeGreaterThanOrEqual(1)
  })

  it('writes the measurements in the units it is asked for', () => {
    const metric = new Uint8Array(
      buildLayoutSheet(room(), { projectName: 'x', units: 'metric' }).output('arraybuffer'),
    )
    const imperial = new Uint8Array(
      buildLayoutSheet(room(), { projectName: 'x', units: 'imperial' }).output('arraybuffer'),
    )
    expect(metric.length).toBeGreaterThan(0)
    expect(imperial.length).toBeGreaterThan(0)
    // The two are laid out from the same numbers, so they are not the same
    // document.
    expect(metric.length).not.toBe(imperial.length)
  })
})
