import { describe, expect, it } from 'vitest'
import { buildContext, capHistory, normaliseAnswer, MAX_HISTORY } from './advisorCore'
import type { AdvisorMessage } from './types'

const TILES = ['square-12', 'rect-12x24']
const PATTERNS = ['stack', 'herringbone']

describe('the estimate the advisor reads', () => {
  it('copies every number the advisor needs', () => {
    const context = buildContext({
      areas: [{ name: 'Floor', lengthMm: 2400, widthMm: 1800, patternId: 'herringbone', tiles: 35 }],
      tiles: [{ name: 'Marble', size: '591 x 296 mm' }],
      patternId: 'herringbone',
      tilesNeeded: 35,
      boxes: 5,
      wastePct: 23.3,
      costLow: 600,
      costHigh: 2400,
      units: 'metric',
    })
    expect(context.areas).toContain('Floor')
    expect(context.areas).toContain('2400 x 1800')
    expect(context.tiles).toContain('Marble')
    expect(context.pattern).toBe('herringbone')
    expect(context.tilesNeeded).toBe(35)
    expect(context.boxes).toBe(5)
    expect(context.wastePct).toBeCloseTo(23.3, 6)
    expect(context.costLow).toBe(600)
    expect(context.units).toBe('metric')
  })

  it('copes with a job with nothing in it', () => {
    const context = buildContext({
      areas: [],
      tiles: [],
      patternId: '',
      tilesNeeded: 0,
      boxes: 0,
      wastePct: 0,
      costLow: 0,
      costHigh: 0,
      units: 'metric',
    })
    expect(context.areas).toBe('')
    expect(context.tiles).toBe('')
  })
})

describe('keeping the conversation short', () => {
  const long: AdvisorMessage[] = Array.from({ length: 20 }, (_, i) => ({
    role: i % 2 === 0 ? ('user' as const) : ('assistant' as const),
    text: `turn ${i}`,
  }))

  it('keeps only the last turns', () => {
    const capped = capHistory(long)
    expect(capped.length).toBeLessThanOrEqual(MAX_HISTORY)
    expect(capped[capped.length - 1].text).toBe('turn 19')
  })

  it('opens on something the user said', () => {
    const capped = capHistory(long)
    expect(capped[0].role).toBe('user')
  })

  it('leaves a short conversation alone', () => {
    const short: AdvisorMessage[] = [
      { role: 'user', text: 'hello' },
      { role: 'assistant', text: 'hello back' },
    ]
    expect(capHistory(short)).toEqual(short)
  })
})

describe('reading the answer', () => {
  it('takes a good answer as it is', () => {
    const answer = normaliseAnswer(
      {
        answer: '  A 12 by 24 tile in a small room is cut on both sides.  ',
        recommendedTileId: 'rect-12x24',
        recommendedPatternId: 'herringbone',
        recommendedGroutWidthMm: 3.175,
        warnings: ['a big tile in a small room'],
        questionsToAsk: ['what is behind the wall'],
        confidence: 'high',
      },
      TILES,
      PATTERNS,
    )
    expect(answer.answer).toBe(
      'A 12 by 24 tile in a small room is cut on both sides.',
    )
    expect(answer.recommendedTileId).toBe('rect-12x24')
    expect(answer.recommendedPatternId).toBe('herringbone')
    expect(answer.recommendedGroutWidthMm).toBeCloseTo(3.175, 6)
    expect(answer.warnings).toEqual(['a big tile in a small room'])
    expect(answer.questionsToAsk).toEqual(['what is behind the wall'])
    expect(answer.confidence).toBe('high')
  })

  it('drops a tile the app cannot lay', () => {
    const answer = normaliseAnswer(
      { recommendedTileId: 'something-made-up' },
      TILES,
      PATTERNS,
    )
    expect(answer.recommendedTileId).toBe('')
  })

  it('drops a pattern the app cannot lay', () => {
    const answer = normaliseAnswer(
      { recommendedPatternId: 'basketweave' },
      TILES,
      PATTERNS,
    )
    expect(answer.recommendedPatternId).toBe('')
  })

  it('refuses a joint that is not a joint', () => {
    expect(
      normaliseAnswer({ recommendedGroutWidthMm: 40 }, TILES, PATTERNS)
        .recommendedGroutWidthMm,
    ).toBe(0)
    expect(
      normaliseAnswer({ recommendedGroutWidthMm: 0.5 }, TILES, PATTERNS)
        .recommendedGroutWidthMm,
    ).toBe(0)
    expect(
      normaliseAnswer({ recommendedGroutWidthMm: 3.175 }, TILES, PATTERNS)
        .recommendedGroutWidthMm,
    ).toBeCloseTo(3.175, 6)
  })

  it('copes with no answer at all', () => {
    const answer = normaliseAnswer(undefined, TILES, PATTERNS)
    expect(answer.answer.length).toBeGreaterThan(0)
    expect(answer.confidence).toBe('low')
    expect(answer.warnings).toEqual([])
  })

  it('throws the rubbish out of the lists', () => {
    const answer = normaliseAnswer(
      {
        warnings: ['good', '', 7, null] as unknown as string[],
        questionsToAsk: [42] as unknown as string[],
      },
      TILES,
      PATTERNS,
    )
    expect(answer.warnings).toEqual(['good'])
    expect(answer.questionsToAsk).toEqual([])
  })
})
