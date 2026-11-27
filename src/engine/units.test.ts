import { describe, expect, it } from 'vitest'
import {
  formatArea,
  formatFractionalInches,
  formatInches,
  formatLength,
  formatMass,
  formatMoney,
  formatVolume,
  fromCanonicalMm,
  inToMm,
  sqftToSqm,
  sqmToSqft,
  toCanonicalMm,
} from './units'

describe('units', () => {
  it('converts inches to millimetres exactly', () => {
    expect(inToMm(1)).toBe(25.4)
    expect(inToMm(12)).toBeCloseTo(304.8, 10)
    expect(inToMm(24)).toBeCloseTo(609.6, 10)
  })

  it('converts a grout joint exactly', () => {
    expect(inToMm(1 / 16)).toBeCloseTo(1.5875, 10)
    expect(inToMm(1 / 8)).toBeCloseTo(3.175, 10)
    expect(inToMm(1 / 4)).toBeCloseTo(6.35, 10)
  })

  it('converts areas both ways', () => {
    expect(sqmToSqft(1)).toBeCloseTo(10.7639, 4)
    expect(sqftToSqm(sqmToSqft(4.5))).toBeCloseTo(4.5, 10)
  })

  it('writes imperial lengths in feet and inches', () => {
    expect(formatLength(304.8, 'imperial')).toBe("1'")
    expect(formatLength(3810, 'imperial')).toBe("12' 6\"")
    expect(formatLength(914.4, 'imperial')).toBe("3'")
  })

  it('never writes twelve inches as one foot and twelve inches', () => {
    expect(formatLength(304.8, 'imperial')).not.toContain('12"')
    expect(formatLength(inToMm(12), 'imperial')).toBe("1'")
  })

  it('writes metric lengths in metres', () => {
    expect(formatLength(304.8, 'metric')).toBe('0.305 m')
    expect(formatLength(3810, 'metric')).toBe('3.810 m')
  })

  it('writes a small imperial length in inches', () => {
    expect(formatInches(304.8, 'imperial')).toBe('12.00"')
    // Metric tile sizes are quoted to the millimetre, which is the nearest
    // anybody makes them.
    expect(formatInches(304.8, 'metric')).toBe('305 mm')
    expect(formatInches(25.4, 'metric')).toBe('25.4 mm')
  })

  it('writes grout joints in sixteenths', () => {
    expect(formatFractionalInches(3.175)).toBe('1/8"')
    expect(formatFractionalInches(1.5875)).toBe('1/16"')
    expect(formatFractionalInches(6.35)).toBe('1/4"')
    expect(formatFractionalInches(4.7625)).toBe('3/16"')
    expect(formatFractionalInches(0)).toBe('0"')
    // A joint that is not a whole sixteenth snaps to the nearest one.
    expect(formatFractionalInches(2.38125)).toBe('1/8"')
  })

  it('writes areas in the unit the reader expects', () => {
    expect(formatArea(1, 'imperial')).toBe('10.8 sq ft')
    expect(formatArea(1, 'metric')).toBe('1.000 m2')
  })

  it('writes volumes and masses', () => {
    expect(formatVolume(3.785, 'imperial')).toBe('1.00 gal')
    expect(formatVolume(10, 'metric')).toBe('10.0 L')
    expect(formatMass(22.6796, 'imperial')).toBe('50 lb')
    expect(formatMass(10, 'metric')).toBe('10.0 kg')
    expect(formatMass(1.5, 'metric')).toBe('1.50 kg')
  })

  it('writes money', () => {
    expect(formatMoney(12.5)).toBe('$12.50')
    expect(formatMoney(1200)).toBe('$1,200')
  })

  it('round trips a typed length', () => {
    const mm = toCanonicalMm(12, 'imperial')
    expect(mm).toBeCloseTo(304.8, 10)
    expect(fromCanonicalMm(mm, 'imperial')).toBeCloseTo(12, 10)
    expect(fromCanonicalMm(toCanonicalMm(3, 'metric'), 'metric')).toBeCloseTo(3, 10)
  })

  it('says so when a number is not a number', () => {
    expect(formatLength(Number.NaN, 'imperial')).toBe('-')
    expect(formatArea(Number.NaN, 'metric')).toBe('-')
    expect(formatMoney(Number.NaN)).toBe('-')
  })
})
