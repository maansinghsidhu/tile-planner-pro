import { describe, expect, it } from 'vitest'
import { confidence, hexColour, numberInRange, numberOrZero, oneOf, strings, text } from './read'
import { toReading } from './measure'
import { toTileReading } from './identify'
import { toDesignAnswer } from './design'
import { toAnswer } from './advisor'

describe('reading the pieces of an answer', () => {
  it('takes a number or nothing', () => {
    expect(numberOrZero(42)).toBe(42)
    expect(numberOrZero(0)).toBe(0)
    expect(numberOrZero('42')).toBe(0)
    expect(numberOrZero(Number.NaN)).toBe(0)
    expect(numberOrZero(undefined)).toBe(0)
  })

  it('takes a number inside a range or nothing', () => {
    expect(numberInRange(5, 1, 10)).toBe(5)
    expect(numberInRange(0, 1, 10)).toBe(0)
    expect(numberInRange(11, 1, 10)).toBe(0)
  })

  it('takes the strings in a list', () => {
    expect(strings(['a', '', 'b'])).toEqual(['a', 'b'])
    expect(strings('not a list')).toEqual([])
    expect(strings([1, null, 'c'])).toEqual(['c'])
  })

  it('takes a string or a fallback', () => {
    expect(text('  hello  ')).toBe('hello')
    expect(text('')).toBe('')
    expect(text('', 'fallback')).toBe('fallback')
  })

  it('takes one of a set of answers or nothing', () => {
    expect(oneOf('stack', ['stack', 'herringbone'] as const)).toBe('stack')
    expect(oneOf('nonsense', ['stack'] as const)).toBe('')
  })

  it('takes how sure the model is', () => {
    expect(confidence('high')).toBe('high')
    expect(confidence('medium')).toBe('medium')
    expect(confidence('low')).toBe('low')
    expect(confidence('very sure')).toBe('low')
    expect(confidence(undefined)).toBe('low')
  })

  it('takes a colour that is a colour', () => {
    expect(hexColour('#B8A590')).toBe('#b8a590')
    expect(hexColour('beige')).toBe('#cfc8ba')
    expect(hexColour('#fff')).toBe('#cfc8ba')
  })
})

describe('reading a room measurement', () => {
  it('takes a good answer as it is', () => {
    const room = toReading({
      lengthMm: 2400,
      widthMm: 1800,
      heightMm: 2400,
      openings: [{ name: 'a door', widthMm: 762, heightMm: 2030 }],
      confidence: 'high',
      notes: 'measured against the door',
    })
    expect(room.lengthMm).toBe(2400)
    expect(room.openings.length).toBe(1)
    expect(room.confidence).toBe('high')
    expect(room.notes).toBe('measured against the door')
  })

  it('copes with no answer at all', () => {
    const room = toReading(undefined)
    expect(room.lengthMm).toBe(0)
    expect(room.openings).toEqual([])
    expect(room.confidence).toBe('low')
  })

  it('drops an opening that is not one', () => {
    const room = toReading({ openings: [{ name: 42 } as never] })
    expect(room.openings.length).toBe(0)
  })
})

describe('reading a tile measurement', () => {
  it('takes a good answer as it is', () => {
    const tile = toTileReading({
      lengthMm: 591,
      widthMm: 296,
      thicknessMm: 9.5,
      material: 'porcelain',
      finish: 'matte',
      isNominal: false,
      confidence: 'medium',
      notes: 'a little under',
    })
    expect(tile.lengthMm).toBe(591)
    expect(tile.material).toBe('porcelain')
    expect(tile.finish).toBe('matte')
    expect(tile.isNominal).toBe(false)
  })

  it('drops a material it does not know', () => {
    expect(toTileReading({ material: 'unobtainium' }).material).toBe('')
    expect(toTileReading({ finish: 'sparkly' }).finish).toBe('')
  })
})

describe('reading the designs', () => {
  it('takes a good answer as it is', () => {
    const answer = toDesignAnswer(
      {
        proposals: [
          {
            name: 'Warm Limestone',
            tileId: 'square-12',
            patternId: 'stack',
            groutColor: '#B8A590',
            groutWidthMm: 3.175,
            trim: 'a bullnose',
            palette: ['#dfd2c4'],
            whyItWorks: 'the grain hides the dirt',
          },
        ],
        notes: 'nothing else to say',
      },
      ['square-12', 'rect-12x24'],
    )
    expect(answer.proposals.length).toBe(1)
    expect(answer.proposals[0].tileId).toBe('square-12')
    expect(answer.proposals[0].groutColor).toBe('#b8a590')
    expect(answer.notes).toBe('nothing else to say')
  })

  it('drops a proposal that names a tile the app cannot lay', () => {
    const answer = toDesignAnswer(
      { proposals: [{ tileId: 'square-12' }, { tileId: 'from-nowhere' }] },
      ['square-12'],
    )
    expect(answer.proposals.length).toBe(1)
  })

  it('falls back to the grid for a pattern it does not know', () => {
    const answer = toDesignAnswer(
      { proposals: [{ tileId: 'square-12', patternId: 'basketweave' }] },
      ['square-12'],
    )
    expect(answer.proposals[0].patternId).toBe('stack')
  })

  it('keeps at most three', () => {
    const answer = toDesignAnswer(
      {
        proposals: [
          { tileId: 'a' },
          { tileId: 'b' },
          { tileId: 'c' },
          { tileId: 'd' },
        ],
      },
      ['a', 'b', 'c', 'd'],
    )
    expect(answer.proposals.length).toBe(3)
  })
})

describe('reading the advisor', () => {
  it('takes a good answer as it is', () => {
    const answer = toAnswer(
      {
        answer: 'A big tile in a small room is cut on both sides.',
        recommendedTileId: 'square-12',
        recommendedPatternId: 'stack',
        recommendedGroutWidthMm: 3.175,
        warnings: ['a big tile'],
        questionsToAsk: ['what is behind the wall'],
        confidence: 'high',
      },
      ['square-12'],
    )
    expect(answer.answer).toBe('A big tile in a small room is cut on both sides.')
    expect(answer.recommendedTileId).toBe('square-12')
    expect(answer.warnings).toEqual(['a big tile'])
  })

  it('drops a tile it does not know', () => {
    expect(toAnswer({ recommendedTileId: 'nope' }, ['square-12']).recommendedTileId).toBe('')
  })

  it('drops a pattern it does not know', () => {
    expect(
      toAnswer({ recommendedPatternId: 'basketweave' }, ['square-12'], [
        'stack',
        'herringbone',
      ]).recommendedPatternId,
    ).toBe('')
  })

  it('refuses a joint that is not a joint', () => {
    expect(
      toAnswer({ recommendedGroutWidthMm: 30 }, ['square-12']).recommendedGroutWidthMm,
    ).toBe(0)
  })

  it('copes with no answer at all', () => {
    const answer = toAnswer(undefined, ['square-12'])
    expect(answer.answer.length).toBeGreaterThan(0)
    expect(answer.confidence).toBe('low')
  })
})
