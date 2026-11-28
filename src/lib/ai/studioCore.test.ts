import { describe, expect, it } from 'vitest'
import {
  normaliseDesign,
  normaliseProposal,
  normaliseRoom,
  normaliseTile,
  patternIds,
  tileIds,
} from './studioCore'

const TILES = tileIds()
const PATTERNS = patternIds()

describe('reading a room measurement', () => {
  it('takes a good measurement as it is', () => {
    const room = normaliseRoom({
      lengthMm: 2400,
      widthMm: 1800,
      heightMm: 2400,
      openings: [{ name: 'a door', widthMm: 762, heightMm: 2030 }],
      confidence: 'high',
      notes: 'measured against the door',
    })
    expect(room.lengthMm).toBe(2400)
    expect(room.widthMm).toBe(1800)
    expect(room.openings.length).toBe(1)
    expect(room.confidence).toBe('high')
  })

  it('throws away a room the size of a warehouse', () => {
    const room = normaliseRoom({ lengthMm: 40000, widthMm: 600 })
    expect(room.lengthMm).toBe(0)
    // A narrow room is perfectly good, so the width stands.
    expect(room.widthMm).toBe(600)
  })

  it('throws away a room smaller than a cupboard', () => {
    expect(normaliseRoom({ lengthMm: 100 }).lengthMm).toBe(0)
  })

  it('drops an opening with no name', () => {
    const room = normaliseRoom(
      { openings: [{ name: '', widthMm: 762, heightMm: 2030 }] },
    )
    expect(room.openings.length).toBe(0)
  })
})

describe('reading a tile measurement', () => {
  it('takes a good measurement as it is', () => {
    const tile = normaliseTile({
      lengthMm: 591,
      widthMm: 296,
      thicknessMm: 9.5,
      material: 'porcelain',
      finish: 'matte',
      isNominal: false,
      confidence: 'high',
      notes: 'a little under the size it was sold as',
    })
    expect(tile.lengthMm).toBe(591)
    expect(tile.material).toBe('porcelain')
    expect(tile.isNominal).toBe(false)
  })

  it('throws away a tile two metres across', () => {
    expect(normaliseTile({ lengthMm: 2000 }).lengthMm).toBe(0)
  })

  it('throws away a tile thinner than a sheet of paper', () => {
    expect(normaliseTile({ thicknessMm: 0.2 }).thicknessMm).toBe(0)
  })
})

describe('reading a design proposal', () => {
  it('takes a good proposal as it is', () => {
    const proposal = normaliseProposal(
      {
        name: 'Warm Limestone',
        tileId: 'square-12',
        patternId: 'stack',
        groutColor: '#B8A590',
        groutWidthMm: 3.175,
        trim: 'a bullnose',
        palette: ['#dfd2c4', '#a3866a'],
        whyItWorks: 'the grain hides the dirt',
      },
      TILES,
      PATTERNS,
    )
    expect(proposal?.tileId).toBe('square-12')
    expect(proposal?.groutColor).toBe('#b8a590')
    expect(proposal?.palette.length).toBe(2)
  })

  it('drops a proposal that names a tile the app cannot lay', () => {
    expect(
      normaliseProposal({ tileId: 'tile-from-nowhere' }, TILES, PATTERNS),
    ).toBeNull()
  })

  it('falls back to the grid for a pattern the app cannot lay', () => {
    const proposal = normaliseProposal(
      { tileId: 'square-12', patternId: 'basketweave' },
      TILES,
      PATTERNS,
    )
    expect(proposal?.patternId).toBe('stack')
  })

  it('throws away a colour that is not a colour', () => {
    const proposal = normaliseProposal(
      { tileId: 'square-12', groutColor: 'beige', palette: ['#fff', 'not a colour'] },
      TILES,
      PATTERNS,
    )
    expect(proposal?.groutColor).toBe('#cfc8ba')
    expect(proposal?.palette).toEqual([])
  })

  it('falls back to an eighth of an inch for a joint that is not one', () => {
    expect(
      normaliseProposal({ tileId: 'square-12', groutWidthMm: 20 }, TILES, PATTERNS)
        ?.groutWidthMm,
    ).toBeCloseTo(3.175, 6)
  })
})

describe('reading the studio answer', () => {
  it('keeps at most three proposals', () => {
    const answer = normaliseDesign(
      {
        proposals: [
          { tileId: 'square-12' },
          { tileId: 'rect-12x24' },
          { tileId: 'rect-3x6' },
          { tileId: 'mosaic-4' },
        ],
      },
      TILES,
      PATTERNS,
    )
    expect(answer.proposals.length).toBe(3)
  })

  it('drops the proposals the app cannot use', () => {
    const answer = normaliseDesign(
      { proposals: [{ tileId: 'square-12' }, { tileId: 'nonsense' }] },
      TILES,
      PATTERNS,
    )
    expect(answer.proposals.length).toBe(1)
  })

  it('copes with no answer at all', () => {
    expect(normaliseDesign(undefined, TILES, PATTERNS).proposals).toEqual([])
  })
})

describe('what the app can lay', () => {
  it('has tiles and patterns to name', () => {
    expect(TILES.length).toBeGreaterThan(5)
    expect(PATTERNS.length).toBeGreaterThan(4)
    expect(TILES).toContain('square-12')
    expect(PATTERNS).toContain('herringbone')
  })
})
