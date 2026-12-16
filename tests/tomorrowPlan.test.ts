import { describe, expect, it } from 'vitest'
import {
  buildLegs,
  consumptionForTemperature,
  fallbackConsumption,
  normalizeEventLocation,
  requiredTarget,
  straightLineKm,
} from '../src/lib/tomorrowPlanCalculations'

const DAY = 86400000
const now = Date.UTC(2026, 11, 16, 21)

describe('normalizeEventLocation', () => {
  it('joins the non empty lines', () => {
    expect(normalizeEventLocation('Bureau\n  123 rue X\n\nMontréal')).toBe('Bureau, 123 rue X, Montréal')
  })
  it('returns undefined when empty', () => {
    expect(normalizeEventLocation('  \n ')).toBeUndefined()
    expect(normalizeEventLocation(undefined)).toBeUndefined()
  })
  it('keeps 200 characters at most', () => {
    expect(normalizeEventLocation('a'.repeat(300))).toHaveLength(200)
  })
})

describe('buildLegs', () => {
  const home = { latitude: 45.5, longitude: -73.6 }
  const a = { latitude: 45.6, longitude: -73.7 }
  const b = { latitude: 45.4, longitude: -73.5 }
  it('goes from stop to stop and back home', () => {
    expect(buildLegs(home, [a, b])).toEqual([
      { from: home, to: a },
      { from: a, to: b },
      { from: b, to: home },
    ])
  })
  it('is empty without stops', () => {
    expect(buildLegs(home, [])).toEqual([])
  })
  it('measures a straight line', () => {
    // Montréal -> Québec is about 233 km as the crow flies
    const km = straightLineKm({ latitude: 45.5019, longitude: -73.5674 }, { latitude: 46.8139, longitude: -71.208 })
    expect(km).toBeGreaterThan(225)
    expect(km).toBeLessThan(240)
  })
})

describe('consumptionForTemperature', () => {
  const sample = (consumption: number, tempC: number, age = 10) => ({
    date: now - age * DAY,
    distance: 50,
    consumption,
    tempC,
  })
  it('takes the highest consumption at a similar temperature', () => {
    expect(consumptionForTemperature([sample(18, -9), sample(22, -11), sample(25, -10)], -10, now)).toBe(25)
  })
  it('needs three samples', () => {
    expect(consumptionForTemperature([sample(18, -9), sample(22, -11)], -10, now)).toBeUndefined()
  })
  it('ignores old samples and other temperatures', () => {
    expect(consumptionForTemperature([sample(18, -9), sample(22, -11), sample(40, -10, 200)], -10, now)).toBeUndefined()
    expect(consumptionForTemperature([sample(18, -9), sample(22, -11), sample(40, -2)], -10, now)).toBeUndefined()
  })
})

describe('fallbackConsumption', () => {
  it('uses the car estimate with a cold factor', () => {
    expect(fallbackConsumption(75, 50, 200, -10)).toBeCloseTo(((75 * 100) / 400) * 1.3)
    expect(fallbackConsumption(75, 50, 200, 5)).toBeCloseTo(((75 * 100) / 400) * 1.15)
    expect(fallbackConsumption(75, 50, 200, 15)).toBeCloseTo(18.75)
  })
  it('rejects unusable inputs', () => {
    expect(fallbackConsumption(75, 0, 200, 0)).toBeUndefined()
    expect(fallbackConsumption(75, 50, 0, 0)).toBeUndefined()
    expect(fallbackConsumption(NaN, 50, 200, 0)).toBeUndefined()
  })
})

describe('requiredTarget', () => {
  const input = { distance: 142, consumption: 25, capacityKwh: 75, reservePercent: 15, usualLimit: 80 }
  it('rounds need + reserve up to 5 %', () => {
    const result = requiredTarget(input)!
    expect(result.needPercent).toBeCloseTo(47.33, 1)
    expect(result.target).toBe(65)
    expect(result.verdict).toBe('ok')
  })
  it('asks to raise the limit when the usual one is too low', () => {
    expect(requiredTarget({ ...input, usualLimit: 60 })).toMatchObject({ target: 65, verdict: 'raise' })
  })
  it('never goes below 30 %', () => {
    expect(requiredTarget({ ...input, distance: 0 })).toMatchObject({ target: 30, verdict: 'ok' })
  })
  it('needs a fast charge above 100 %', () => {
    expect(requiredTarget({ ...input, distance: 400 })).toMatchObject({ target: 100, verdict: 'needsFastCharge' })
  })
  it('rejects invalid inputs', () => {
    expect(requiredTarget({ ...input, distance: -1 })).toBeUndefined()
    expect(requiredTarget({ ...input, consumption: 0 })).toBeUndefined()
    expect(requiredTarget({ ...input, capacityKwh: NaN })).toBeUndefined()
  })
})
