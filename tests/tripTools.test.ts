import { describe, expect, it } from 'vitest'
import { simulateTripScenario, splitExpenses, type TripScenario } from '../src/lib/tripTools'

const scenario: TripScenario = {
  soc: 80,
  reserve: 20,
  capacityKwh: 75,
  baselineConsumption: 20,
  temperatureC: 20,
  speedKmh: 90,
  distanceKm: 200,
}

describe('hypothetical trip scenario', () => {
  it('uses the stated baseline, reserve and capacity', () => {
    expect(simulateTripScenario(scenario)).toEqual({ consumption: 20, energy: 45, range: 225 })
    expect(simulateTripScenario({ ...scenario, reserve: 90 })?.range).toBe(0)
  })
  it('applies the documented cold and speed factors', () => {
    const result = simulateTripScenario({ ...scenario, temperatureC: -10, speedKmh: 120 })!
    expect(result.consumption).toBeCloseTo(20 * 1.3 * (1 + 0.3 * ((120 / 90) ** 2 - 1)))
    expect(result.range).toBeLessThan(225)
  })
  it('rejects invalid and non-finite scenarios', () => {
    for (const changes of [
      { soc: NaN },
      { reserve: -1 },
      { capacityKwh: 0 },
      { temperatureC: -41 },
      { speedKmh: 0 },
      { baselineConsumption: Infinity },
      { distanceKm: 0 },
    ]) {
      expect(simulateTripScenario({ ...scenario, ...changes })).toBeUndefined()
    }
  })
})

describe('equal expense split', () => {
  it('reconciles all cents including remainder and accepts both decimal marks', () => {
    expect(splitExpenses('23,50 + 12.01', '3')).toEqual({
      totalCents: 3551,
      lowerCents: 1183,
      extraPeople: 2,
      people: 3,
    })
    expect(splitExpenses('0.01', '3')).toEqual({ totalCents: 1, lowerCents: 0, extraPeople: 1, people: 3 })
    expect(splitExpenses('12+3', '3')).toEqual({ totalCents: 1500, lowerCents: 500, extraPeople: 0, people: 3 })
  })
  it('rejects malformed, negative, oversized amounts and invalid participant counts', () => {
    for (const [amount, people] of [
      ['', '3'],
      ['1.001', '3'],
      ['-1', '3'],
      ['1+', '3'],
      ['10000001', '2'],
      ['1', '0'],
      ['1', '100'],
      ['1', '1.5'],
    ]) {
      expect(splitExpenses(amount!, people!)).toBeUndefined()
    }
  })
})
